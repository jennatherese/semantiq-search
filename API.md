# 📡 API Documentation

## Base URLs

- **Backend API**: `http://localhost:5000/api`
- **AI Service**: `http://localhost:5001`

---

## Authentication

Currently no authentication required (MVP). Production should add JWT tokens.

---

## Backend API Endpoints

### 1. Search Documents

**POST** `/api/search`

Perform hybrid semantic + keyword search.

#### Request Body
```json
{
  "query": "machine learning",
  "filters": {
    "category": "Technology",
    "tags": ["AI", "research"]
  },
  "limit": 10,
  "semanticWeight": 0.7
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `query` | string | Yes | Search query (1-500 chars) |
| `filters` | object | No | Filter by category/tags |
| `limit` | number | No | Max results (default: 10, max: 50) |
| `semanticWeight` | number | No | 0-1, where 0=keyword only, 1=semantic only (default: 0.7) |

#### Response
```json
{
  "results": [
    {
      "_id": "65f1234567890abcdef12345",
      "title": "Introduction to Machine Learning",
      "snippet": "Machine learning is a subset of artificial intelligence...",
      "content": "Full document text...",
      "metadata": {
        "category": "Technology",
        "tags": ["AI", "machine learning", "data science"],
        "uploadDate": "2026-03-08T10:30:00.000Z",
        "fileType": "pdf",
        "source": "https://arxiv.org/abs/1234.5678"
      },
      "score": 79,
      "semanticScore": 69,
      "keywordScore": 100
    }
  ],
  "meta": {
    "searchId": "search_1234567890",
    "totalResults": 10,
    "query": "machine learning",
    "semanticWeight": 0.7,
    "responseTime": 587
  }
}
```

#### Status Codes

- `200 OK`: Success
- `400 Bad Request`: Invalid query or parameters
- `500 Internal Server Error`: Server error

#### Example
```javascript
const response = await fetch('http://localhost:5000/api/search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: 'climate change',
    semanticWeight: 0.8
  })
});

const data = await response.json();
console.log(data.results);
```

---

### 2. Submit Feedback

**POST** `/api/search/feedback`

Submit user feedback on search result relevance.

#### Request Body
```json
{
  "documentId": "65f1234567890abcdef12345",
  "searchId": "search_1234567890",
  "relevant": true
}
```

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `documentId` | string | Yes | MongoDB document ID |
| `searchId` | string | Yes | Search session ID |
| `relevant` | boolean | Yes | true = relevant, false = not relevant |

#### Response
```json
{
  "success": true,
  "message": "Feedback recorded"
}
```

#### Status Codes

- `200 OK`: Feedback saved
- `400 Bad Request`: Invalid IDs
- `500 Internal Server Error`: Server error

---

### 3. Upload Documents

**POST** `/api/documents`

Upload one or more documents for indexing.

#### Request

**Content-Type**: `multipart/form-data`
```
files: [File, File, ...]
category: "Technology"  (optional)
tags: ["AI", "research"]  (optional, JSON array as string)
```

#### Response
```json
{
  "success": true,
  "results": [
    {
      "filename": "paper.pdf",
      "documentId": "65f1234567890abcdef12345",
      "chunks": 5,
      "status": "success"
    },
    {
      "filename": "data.csv",
      "documentId": "65f1234567890abcdef12346",
      "chunks": 1,
      "status": "success"
    }
  ],
  "uploaded": 2,
  "failed": 0
}
```

#### Status Codes

- `200 OK`: Upload successful
- `400 Bad Request`: Invalid files or too large
- `413 Payload Too Large`: File size exceeds limit (10MB)
- `500 Internal Server Error`: Processing failed

#### Example
```javascript
const formData = new FormData();
formData.append('files', pdfFile);
formData.append('files', txtFile);
formData.append('category', 'Research');
formData.append('tags', JSON.stringify(['AI', 'ML']));

const response = await fetch('http://localhost:5000/api/documents', {
  method: 'POST',
  body: formData
});

const data = await response.json();
```

---

### 4. List Documents

**GET** `/api/documents`

Retrieve all documents (paginated).

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `page` | number | No | Page number (default: 1) |
| `limit` | number | No | Results per page (default: 20, max: 100) |
| `category` | string | No | Filter by category |

#### Response
```json
{
  "documents": [
    {
      "_id": "65f1234567890abcdef12345",
      "title": "Introduction to Machine Learning",
      "metadata": {
        "category": "Technology",
        "tags": ["AI"],
        "uploadDate": "2026-03-08T10:30:00.000Z"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 109,
    "pages": 6
  }
}
```

---

### 5. Get Analytics

**GET** `/api/analytics`

Retrieve search analytics and metrics.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `timeRange` | string | No | "7d", "30d", "90d" (default: "30d") |

#### Response
```json
{
  "searches": {
    "total": 1547,
    "avgPerDay": 51.5,
    "topQueries": [
      { "query": "machine learning", "count": 234 },
      { "query": "climate change", "count": 189 }
    ]
  },
  "documents": {
    "total": 109,
    "categories": {
      "Technology": 63,
      "Health": 20,
      "Science": 11
    }
  },
  "performance": {
    "avgResponseTime": 587,
    "avgSimilarity": 67.5
  },
  "feedback": {
    "total": 342,
    "relevant": 289,
    "notRelevant": 53,
    "relevanceRate": 0.845
  }
}
```

---

## AI Service Endpoints

### 1. Generate Text Embedding

**POST** `/embed`

Generate vector embedding for text.

#### Request Body
```json
{
  "text": "Machine learning is a subset of AI"
}
```

#### Response
```json
{
  "embedding": [0.123, -0.456, 0.789, ...],  // 384 floats
  "dimensions": 384,
  "model": "sentence-transformers/all-MiniLM-L6-v2"
}
```

#### Status Codes

- `200 OK`: Success
- `400 Bad Request`: Missing or empty text
- `500 Internal Server Error`: Model error

---

### 2. Generate Image Embedding

**POST** `/embed-image`

Generate vector embedding for image using CLIP.

#### Request

**Content-Type**: `multipart/form-data`
```
image: [File]
```

#### Response
```json
{
  "embedding": [0.234, -0.567, ...],  // 512 floats (CLIP)
  "dimensions": 512,
  "model": "openai/clip-vit-base-patch32"
}
```

---

### 3. Process Document

**POST** `/process-doc`

Extract text from document and generate embeddings.

#### Request

**Content-Type**: `multipart/form-data`
```
file: [File]
```

#### Response
```json
{
  "text": "Full extracted text...",
  "chunks": [
    {
      "text": "First 500 characters...",
      "embedding": [0.123, -0.456, ...]
    },
    {
      "text": "Next 500 characters...",
      "embedding": [0.234, -0.567, ...]
    }
  ],
  "metadata": {
    "fileType": "pdf",
    "pages": 12,
    "wordCount": 3456,
    "language": "en"
  }
}
```

---

## Error Responses

All endpoints return errors in this format:
```json
{
  "error": {
    "code": "INVALID_QUERY",
    "message": "Query must be between 1 and 500 characters",
    "field": "query"
  }
}
```

### Common Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_QUERY` | 400 | Query validation failed |
| `FILE_TOO_LARGE` | 413 | File exceeds 10MB limit |
| `UNSUPPORTED_FORMAT` | 400 | File type not supported |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |
| `SERVICE_UNAVAILABLE` | 503 | AI service down |

---

## Rate Limits

| Endpoint | Limit |
|----------|-------|
| `/api/search` | 100 requests/15min per IP |
| `/api/documents` | 20 uploads/hour per IP |
| `/embed` | 200 requests/15min |

**Headers returned:**
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Requests remaining
- `X-RateLimit-Reset`: Unix timestamp when limit resets

---

## Webhooks (Future)

Future versions may support webhooks for:
- Document processing complete
- Batch upload finished
- Model retraining complete

---

## SDK Examples

### JavaScript/TypeScript
```javascript
class SemantiQClient {
  constructor(baseURL = 'http://localhost:5000/api') {
    this.baseURL = baseURL;
  }

  async search(query, options = {}) {
    const response = await fetch(`${this.baseURL}/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, ...options })
    });
    return response.json();
  }

  async upload(files, metadata = {}) {
    const formData = new FormData();
    files.forEach(file => formData.append('files', file));
    Object.entries(metadata).forEach(([key, val]) => {
      formData.append(key, JSON.stringify(val));
    });

    const response = await fetch(`${this.baseURL}/documents`, {
      method: 'POST',
      body: formData
    });
    return response.json();
  }

  async feedback(documentId, searchId, relevant) {
    const response = await fetch(`${this.baseURL}/search/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId, searchId, relevant })
    });
    return response.json();
  }
}

// Usage
const client = new SemantiQClient();
const results = await client.search('machine learning', { semanticWeight: 0.8 });
```

### Python
```python
import requests

class SemantiQClient:
    def __init__(self, base_url='http://localhost:5000/api'):
        self.base_url = base_url

    def search(self, query, semantic_weight=0.7, filters=None):
        response = requests.post(f'{self.base_url}/search', json={
            'query': query,
            'semanticWeight': semantic_weight,
            'filters': filters or {}
        })
        return response.json()

    def upload(self, file_paths, category=None, tags=None):
        files = [('files', open(path, 'rb')) for path in file_paths]
        data = {}
        if category:
            data['category'] = category
        if tags:
            data['tags'] = json.dumps(tags)
        
        response = requests.post(f'{self.base_url}/documents', files=files, data=data)
        return response.json()

# Usage
client = SemantiQClient()
results = client.search('climate change', semantic_weight=0.9)
```

---

## Testing

### Postman Collection

Import this collection for easy API testing:
```json
{
  "info": { "name": "SemantiQ API" },
  "item": [
    {
      "name": "Search",
      "request": {
        "method": "POST",
        "url": "http://localhost:5000/api/search",
        "header": [{"key": "Content-Type", "value": "application/json"}],
        "body": {
          "mode": "raw",
          "raw": "{\"query\": \"machine learning\", \"semanticWeight\": 0.7}"
        }
      }
    }
  ]
}
```

### cURL Examples
```bash
# Search
curl -X POST http://localhost:5000/api/search \
  -H "Content-Type: application/json" \
  -d '{"query": "machine learning", "semanticWeight": 0.7}'

# Upload
curl -X POST http://localhost:5000/api/documents \
  -F "files=@paper.pdf" \
  -F "category=Research"

# Feedback
curl -X POST http://localhost:5000/api/search/feedback \
  -H "Content-Type: application/json" \
  -d '{"documentId": "65f123...", "searchId": "search_123...", "relevant": true}'
```

---

## Versioning

Current version: **v1**

Future versions will be prefixed: `/api/v2/search`

Breaking changes will increment major version.