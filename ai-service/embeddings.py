"""
embeddings.py
Handles loading of sentence-transformer (text) and CLIP (image) models,
and provides functions to generate embeddings.
Models are loaded once at startup and reused across requests (singleton pattern).
"""

import os
import numpy as np
from sentence_transformers import SentenceTransformer
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import torch

# ── Model configuration ──────────────────────────────────────────────────────
TEXT_MODEL_NAME = os.getenv("TEXT_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
IMAGE_MODEL_NAME = os.getenv("IMAGE_MODEL", "openai/clip-vit-base-patch32")

# ── Lazy-loaded model singletons ──────────────────────────────────────────────
_text_model: SentenceTransformer | None = None
_clip_model: CLIPModel | None = None
_clip_processor: CLIPProcessor | None = None


def get_text_model() -> SentenceTransformer:
    """Load and cache the sentence-transformer text embedding model."""
    global _text_model
    if _text_model is None:
        print(f"[Embeddings] Loading text model: {TEXT_MODEL_NAME}...")
        _text_model = SentenceTransformer(TEXT_MODEL_NAME)
        print("[Embeddings] ✅ Text model loaded.")
    return _text_model


def get_clip_model():
    """Load and cache CLIP model and processor for image embeddings."""
    global _clip_model, _clip_processor
    if _clip_model is None:
        print(f"[Embeddings] Loading CLIP model: {IMAGE_MODEL_NAME}...")
        _clip_model = CLIPModel.from_pretrained(IMAGE_MODEL_NAME)
        _clip_processor = CLIPProcessor.from_pretrained(IMAGE_MODEL_NAME)
        _clip_model.eval()
        print("[Embeddings] ✅ CLIP model loaded.")
    return _clip_model, _clip_processor


def generate_text_embedding(text: str) -> list[float]:
    """
    Generate a 384-dimensional embedding for the given text using MiniLM.

    Args:
        text: Input text string (will be truncated to 512 tokens)

    Returns:
        List of 384 floats (embedding vector)
    """
    if not text or not text.strip():
        raise ValueError("Text cannot be empty.")

    model = get_text_model()
    # encode() normalizes embeddings by default for cosine similarity
    embedding = model.encode(text.strip(), normalize_embeddings=True)
    return embedding.tolist()


def generate_image_embedding(image: Image.Image) -> list[float]:
    """
    Generate a CLIP image embedding for the given PIL Image.

    Args:
        image: PIL Image object

    Returns:
        List of floats representing the image embedding
    """
    clip_model, clip_processor = get_clip_model()

    inputs = clip_processor(images=image, return_tensors="pt")

    with torch.no_grad():
        image_features = clip_model.get_image_features(**inputs)

    # L2 normalize for cosine similarity comparisons
    image_features = image_features / image_features.norm(dim=-1, keepdim=True)
    return image_features.squeeze().cpu().numpy().tolist()


def generate_batch_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Generate embeddings for a batch of texts efficiently.

    Args:
        texts: List of text strings

    Returns:
        List of embedding vectors
    """
    if not texts:
        return []

    model = get_text_model()
    embeddings = model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
    return [emb.tolist() for emb in embeddings]
