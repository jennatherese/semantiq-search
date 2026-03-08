"""
document_processor.py
Handles extraction of text from different file formats and smart chunking
of long documents into overlapping segments for better semantic search.
"""

import os
import json
import csv
import io
from typing import Optional
from embeddings import generate_text_embedding, generate_batch_embeddings


# ── Chunking configuration ────────────────────────────────────────────────────
CHUNK_SIZE = 500      # characters per chunk
CHUNK_OVERLAP = 50    # chars overlap between consecutive chunks


def extract_text_from_file(file_path: str, file_type: str) -> tuple[str, str]:
    """
    Extract raw text and title from a file.

    Args:
        file_path: Absolute path to the uploaded file
        file_type: One of 'pdf', 'json', 'csv', 'txt'

    Returns:
        Tuple of (title, content)
    """
    file_type = file_type.lower().strip()

    if file_type == 'pdf':
        return _extract_pdf(file_path)
    elif file_type == 'json':
        return _extract_json(file_path)
    elif file_type == 'csv':
        return _extract_csv(file_path)
    elif file_type in ('txt', 'text'):
        return _extract_txt(file_path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")


def _extract_pdf(file_path: str) -> tuple[str, str]:
    """Extract text from PDF using pypdf."""
    try:
        from pypdf import PdfReader
        reader = PdfReader(file_path)
        title = os.path.splitext(os.path.basename(file_path))[0]

        pages_text = []
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                pages_text.append(page_text.strip())

        content = '\n\n'.join(pages_text)

        # Try to extract title from first 200 chars
        if pages_text and len(pages_text[0]) > 10:
            first_line = pages_text[0].split('\n')[0][:100].strip()
            if first_line:
                title = first_line

        return title, content
    except Exception as e:
        raise RuntimeError(f"Failed to parse PDF: {str(e)}")


def _extract_json(file_path: str) -> tuple[str, str]:
    """Extract text from JSON. Supports objects, arrays, and nested structures."""
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

        title = os.path.splitext(os.path.basename(file_path))[0]

        # Recursively flatten JSON to readable text
        content = _json_to_text(data)

        # Use 'title' or 'name' field from JSON if available
        if isinstance(data, dict):
            title = data.get('title') or data.get('name') or title

        return title, content
    except Exception as e:
        raise RuntimeError(f"Failed to parse JSON: {str(e)}")


def _json_to_text(obj, indent=0) -> str:
    """Recursively convert JSON object to human-readable text."""
    lines = []
    prefix = '  ' * indent

    if isinstance(obj, dict):
        for key, val in obj.items():
            if isinstance(val, (dict, list)):
                lines.append(f"{prefix}{key}:")
                lines.append(_json_to_text(val, indent + 1))
            else:
                lines.append(f"{prefix}{key}: {val}")
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            if isinstance(item, (dict, list)):
                lines.append(f"{prefix}[{i}]:")
                lines.append(_json_to_text(item, indent + 1))
            else:
                lines.append(f"{prefix}- {item}")
    else:
        lines.append(f"{prefix}{obj}")

    return '\n'.join(lines)


def _extract_csv(file_path: str) -> tuple[str, str]:
    """Extract text from CSV by converting rows into readable sentences."""
    try:
        import pandas as pd
        df = pd.read_csv(file_path)
        title = os.path.splitext(os.path.basename(file_path))[0]

        # Convert each row to a readable string
        rows = []
        for _, row in df.iterrows():
            row_text = ', '.join([f"{col}: {val}" for col, val in row.items() if str(val) != 'nan'])
            rows.append(row_text)

        content = f"CSV file with {len(df)} rows and {len(df.columns)} columns: {', '.join(df.columns.tolist())}\n\n"
        content += '\n'.join(rows[:500])  # limit to first 500 rows for sanity

        return title, content
    except Exception as e:
        raise RuntimeError(f"Failed to parse CSV: {str(e)}")


def _extract_txt(file_path: str) -> tuple[str, str]:
    """Extract text from plain text file."""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='replace') as f:
            content = f.read().strip()

        title = os.path.splitext(os.path.basename(file_path))[0]

        # Use first non-empty line as title
        first_line = next((line.strip() for line in content.splitlines() if line.strip()), title)
        if len(first_line) <= 120:
            title = first_line

        return title, content
    except Exception as e:
        raise RuntimeError(f"Failed to read text file: {str(e)}")


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[str]:
    """
    Split text into overlapping chunks for embedding.

    Uses character-level splitting with configurable overlap to preserve
    context between adjacent chunks.

    Args:
        text: Input text to chunk
        chunk_size: Maximum characters per chunk
        overlap: Number of overlapping characters between consecutive chunks

    Returns:
        List of text chunk strings
    """
    if not text or len(text) <= chunk_size:
        return [text] if text else []

    chunks = []
    start = 0
    text_len = len(text)

    while start < text_len:
        end = min(start + chunk_size, text_len)

        # Try to break at a sentence boundary (period, newline) within the last 100 chars
        if end < text_len:
            boundary_search = text[max(end - 100, start):end]
            last_period = max(
                boundary_search.rfind('. '),
                boundary_search.rfind('\n'),
                boundary_search.rfind('? '),
                boundary_search.rfind('! ')
            )
            if last_period > 0:
                end = max(end - 100, start) + last_period + 1

        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)

        start = end - overlap  # move back by overlap chars

    return chunks


def process_document(file_path: str, file_type: str) -> dict:
    """
    Full pipeline: extract text → chunk → generate embeddings.

    Args:
        file_path: Path to uploaded file
        file_type: File extension (pdf, json, csv, txt)

    Returns:
        dict with keys: title, content, embedding, chunks, language
    """
    # 1. Extract text
    title, content = extract_text_from_file(file_path, file_type)

    if not content or not content.strip():
        raise ValueError("No text content could be extracted from the document.")

    # 2. Generate embedding for the full document (first 5000 chars for speed)
    embedding_text = content[:5000]
    embedding = generate_text_embedding(embedding_text)

    # 3. Create chunks and generate per-chunk embeddings
    text_chunks = chunk_text(content)

    chunk_embeddings = []
    if text_chunks:
        # Use batch encoding for performance
        try:
            embeddings_list = generate_batch_embeddings(text_chunks)
            for i, (chunk_text_val, chunk_emb) in enumerate(zip(text_chunks, embeddings_list)):
                chunk_embeddings.append({
                    'text': chunk_text_val,
                    'embedding': chunk_emb,
                    'chunkIndex': i
                })
        except Exception as e:
            print(f"[DocProcessor] Warning: chunk embedding failed: {e}")

    return {
        'title': title,
        'content': content,
        'embedding': embedding,
        'chunks': chunk_embeddings,
        'language': 'en'  # language detection can be added later
    }
