"""
app.py
Flask AI Service for the Semantic Search Engine.
Exposes endpoints for text embedding, image embedding, and document processing.
"""

import os
import tempfile
import traceback
from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from dotenv import load_dotenv

load_dotenv()

from embeddings import generate_text_embedding, generate_image_embedding, get_text_model, get_clip_model
from document_processor import process_document

app = Flask(__name__)
CORS(app)

FLASK_PORT = int(os.getenv("FLASK_PORT", 5001))

print("[App] Pre-warming text embedding model...")
get_text_model()
print("[App] ✅ Models ready.")


@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'service': 'semantic-search-ai',
        'models': {
            'text': os.getenv('TEXT_MODEL', 'sentence-transformers/all-MiniLM-L6-v2'),
            'image': os.getenv('IMAGE_MODEL', 'openai/clip-vit-base-patch32')
        }
    })


@app.route('/embed', methods=['POST'])
def embed_text():
    try:
        data = request.get_json(force=True)
        text = data.get('text', '').strip()
        if not text:
            return jsonify({'error': 'text field is required and cannot be empty'}), 400
        embedding = generate_text_embedding(text)
        return jsonify({'embedding': embedding, 'dimensions': len(embedding)})
    except Exception as e:
        app.logger.error(f"[/embed] Error: {traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500


@app.route('/embed-image', methods=['POST'])
def embed_image():
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'image file is required in form data'}), 400
        image_file = request.files['image']
        image = Image.open(image_file.stream).convert('RGB')
        embedding = generate_image_embedding(image)
        return jsonify({'embedding': embedding, 'dimensions': len(embedding)})
    except Exception as e:
        app.logger.error(f"[/embed-image] Error: {traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500


@app.route('/embed-text-clip', methods=['POST'])
def embed_text_clip():
    try:
        import torch
        data = request.get_json(force=True)
        text = data.get('text', '').strip()
        if not text:
            return jsonify({'error': 'text is required'}), 400
        clip_model, clip_processor = get_clip_model()
        inputs = clip_processor(text=[text], return_tensors="pt", padding=True, truncation=True, max_length=77)
        with torch.no_grad():
            text_features = clip_model.get_text_features(input_ids=inputs['input_ids'], attention_mask=inputs['attention_mask'])
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)
        emb = text_features[0].tolist()
        return jsonify({'embedding': emb, 'dimensions': len(emb)})
    except Exception as e:
        app.logger.error(f"[/embed-text-clip] Error: {traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500


@app.route('/process-document', methods=['POST'])
def process_document_endpoint():
    tmp_path = None
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'file field is required'}), 400
        file = request.files['file']
        file_type = request.form.get('file_type', 'txt').lower().strip()
        if not file.filename:
            return jsonify({'error': 'Uploaded file has no filename'}), 400
        suffix = f'.{file_type}'
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            file.save(tmp.name)
            tmp_path = tmp.name
        result = process_document(tmp_path, file_type)
        return jsonify(result)
    except ValueError as e:
        return jsonify({'error': str(e)}), 422
    except Exception as e:
        app.logger.error(f"[/process-document] Error: {traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


@app.route('/embed-batch', methods=['POST'])
def embed_batch():
    try:
        from embeddings import generate_batch_embeddings
        data = request.get_json(force=True)
        texts = data.get('texts', [])
        if not texts or not isinstance(texts, list):
            return jsonify({'error': 'texts must be a non-empty array'}), 400
        if len(texts) > 100:
            return jsonify({'error': 'Maximum 100 texts per batch'}), 400
        embeddings = generate_batch_embeddings(texts)
        return jsonify({'embeddings': embeddings, 'count': len(embeddings)})
    except Exception as e:
        app.logger.error(f"[/embed-batch] Error: {traceback.format_exc()}")
        return jsonify({'error': str(e)}), 500


if __name__ == '__main__':
    print(f"\n🐍 AI Service starting on http://localhost:{FLASK_PORT}")
    print(f"   Text model: {os.getenv('TEXT_MODEL', 'sentence-transformers/all-MiniLM-L6-v2')}")
    print(f"   Image model: {os.getenv('IMAGE_MODEL', 'openai/clip-vit-base-patch32')}\n")
    app.run(host='0.0.0.0', port=FLASK_PORT, debug=(os.getenv('FLASK_ENV') == 'development'))