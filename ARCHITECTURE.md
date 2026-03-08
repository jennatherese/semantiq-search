# 🏗️ System Architecture

## Overview

SemantiQ uses a **microservices architecture** with three independent services:
1. **Frontend** (React) - User interface
2. **Backend** (Node.js) - Business logic & API
3. **AI Service** (Python) - Embedding generation & NLP

This separation allows independent scaling, technology optimization, and fault isolation.

---

## System Architecture Diagram
```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER                               │
│                                                                       │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │              React 18 + Vite Frontend                         │  │
│  │                                                               │  │
│  │  Components:                                                  │  │
│  │  • SearchBar          → User query input + slider            │  │
│  │  • ResultsDisplay     → Search results with scores           │  │
│  │  • FilterPanel        → Category/tag filtering               │  │
│  │  • UploadDocuments    → Multi-file upload interface          │  │
│  │  • ImageUpload        → CLIP-based image search              │  │
│  │  • Analytics          → Dashboard with charts                │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                │                                     │
│                                │ HTTPS/REST API                      │
│                                │ (Axios Client)                      │
└────────────────────────────────┼─────────────────────────────────────┘
                                 │
┌────────────────────────────────┼─────────────────────────────────────┐
│                          API LAYER                                   │
│                                │                                      │
│  ┌─────────────────────────────▼──────────────────────────────────┐ │
│  │            Node.js 18 + Express Backend                        │ │
│  │                                                                 │ │
│  │  Routes:                                                        │ │
│  │  • POST   /api/search          → Hybrid semantic search        │ │
│  │  • POST   /api/search/feedback → User relevance feedback       │ │
│  │  • POST   /api/documents       → Upload & process docs         │ │
│  │  • GET    /api/documents       → List all documents            │ │
│  │  • GET    /api/analytics       → Search metrics                │ │
│  │                                                                 │ │
│  │  Services:                                                      │ │
│  │  • vectorSearch.js    → Hybrid search algorithm                │ │
│  │  • upload.js          → File processing middleware             │ │
│  └───────────┬────────────────────────────────┬───────────────────┘ │
│              │                                │                      │
│              │ HTTP POST                      │ MongoDB Driver       │
│              │ (embedding requests)           │ (queries/inserts)    │
└──────────────┼────────────────────────────────┼──────────────────────┘
               │                                │
┌──────────────▼────────────────┐  ┌───────────▼──────────────────────┐
│     AI SERVICE LAYER          │  │      DATA LAYER                  │
│                               │  │                                  │
│  ┌─────────────────────────┐ │  │  ┌────────────────────────────┐ │
│  │  Python 3.10 + Flask    │ │  │  │    MongoDB Atlas           │ │
│  │                         │ │  │  │                            │ │
│  │  Models:                │ │  │  │  Collections:              │ │
│  │  • Sentence Transformer │ │  │  │  • documents               │ │
│  │    (all-MiniLM-L6-v2)  │ │  │  │    - title, content        │ │
│  │    → 384-dim vectors   │ │  │  │    - embedding (384D)      │ │
│  │                         │ │  │  │    - metadata              │ │
│  │  • CLIP (ViT-B/32)     │ │  │  │                            │ │
│  │    → Image embeddings   │ │  │  │  • searches                │ │
│  │                         │ │  │  │    - query, results        │ │
│  │  Endpoints:             │ │  │  │    - timestamp, scores     │ │
│  │  • POST /embed          │ │  │  │                            │ │
│  │  • POST /embed-image    │ │  │  │  • feedback                │ │
│  │  • POST /process-doc    │ │  │  │    - user ratings          │ │
│  └─────────────────────────┘ │  │  │    - relevance data        │ │
│                               │  │  └────────────────────────────┘ │
└───────────────────────────────┘  └──────────────────────────────────┘
```

---

## Data Flow

### 1. Document Upload Flow
```
User Uploads PDF
     │
     ├→ Frontend validates file type/size
     │
     ├→ POST /api/documents (multipart/form-data)
     │
     ├→ Backend: Multer middleware saves to disk
     │
     ├→ POST http://localhost:5001/process-doc
     │   │
     │   ├→ AI Service: Extract text (PyPDF2)
     │   ├→ AI Service: Split into chunks (500 chars, 50 overlap)
     │   ├→ AI Service: Generate embeddings (Sentence Transformer)
     │   └→ Returns: {chunks, embeddings, metadata}
     │
     ├→ Backend: Store in MongoDB
     │   {
     │     title: "...",
     │     content: "...",
     │     embedding: [0.123, -0.456, ...], // 384 dimensions
     │     chunks: [{text, embedding}, ...],
     │     metadata: {category, tags, uploadDate, fileType}
     │   }
     │
     └→ Response: {success: true, documentId: "..."}
```

### 2. Search Flow
```
User Types Query: "machine learning"
     │
     ├→ Frontend: Slider position = 0.7 (semantic weight)
     │
     ├→ POST /api/search
     │   Body: {query: "machine learning", semanticWeight: 0.7}
     │
     ├→ Backend: Generate query embedding
     │   POST http://localhost:5001/embed
     │   Returns: [0.234, -0.567, ...] // 384D vector
     │
     ├→ Backend: Hybrid search algorithm (vectorSearch.js)
     │   │
     │   ├→ Fetch documents from MongoDB (limit 300)
     │   │
     │   ├→ For each document:
     │   │   • Semantic Score = cosineSimilarity(queryVector, docVector) × 100
     │   │   • Keyword Score = (matched words / total words) × 100
     │   │   • Combined Score = (semantic × 0.7) + (keyword × 0.3)
     │   │
     │   ├→ Sort by combined score (descending)
     │   └→ Return top 10 results
     │
     ├→ Backend: Save search to analytics
     │   Collection: searches
     │   {query, resultCount, avgScore, timestamp}
     │
     └→ Response: {
         results: [
           {
             title: "Introduction to Machine Learning",
             score: 79,
             semanticScore: 69,
             keywordScore: 100,
             content: "..."
           },
           ...
         ],
         meta: {searchId, totalResults, responseTime}
       }
```

### 3. Feedback Loop
```
User Clicks "Relevant" Button
     │
     ├→ POST /api/search/feedback
     │   Body: {documentId, searchId, relevant: true}
     │
     ├→ Backend: Store feedback
     │   Collection: feedback (hypothetical - not yet implemented)
     │   {documentId, searchId, relevant, timestamp}
     │
     └→ Future: Use for model fine-tuning
         • Identify poorly ranked relevant docs
         • Re-weight semantic vs keyword
         • Train custom embedding model
```

---

## Database Schema

### Documents Collection
```javascript
{
  _id: ObjectId("..."),
  title: "Introduction to Machine Learning",
  content: "Full text of the document...",
  embedding: [0.123, -0.456, 0.789, ...], // 384 floats
  chunks: [
    {
      text: "Machine learning is a subset...",
      embedding: [0.234, -0.567, ...]
    },
    ...
  ],
  metadata: {
    category: "Technology",
    tags: ["AI", "machine learning", "data science"],
    uploadDate: ISODate("2026-03-08T..."),
    fileType: "pdf",
    language: "en",
    source: "https://arxiv.org/...",
    authors: "John Doe, Jane Smith"
  },
  createdAt: ISODate("2026-03-08T..."),
  updatedAt: ISODate("2026-03-08T...")
}
```

### Searches Collection
```javascript
{
  _id: ObjectId("..."),
  query: "machine learning",
  filters: {category: "Technology"},
  resultCount: 10,
  avgSimilarity: 67.5,
  semanticWeight: 0.7,
  responseTime: 587, // milliseconds
  timestamp: ISODate("2026-03-08T...")
}
```

### Feedback Collection (Future)
```javascript
{
  _id: ObjectId("..."),
  searchId: ObjectId("..."),
  documentId: ObjectId("..."),
  relevant: true,
  userId: "anonymous", // or user ID if auth enabled
  timestamp: ISODate("2026-03-08T...")
}
```

---

## Technology Choices & Rationale

### Frontend: React + Vite

**Why React?**
- Component reusability
- Large ecosystem
- Easy state management
- Fast development

**Why Vite?**
- 10x faster than Create React App
- Hot module replacement
- Optimized production builds

### Backend: Node.js + Express

**Why Node.js?**
- Same language as frontend (JavaScript)
- Non-blocking I/O (fast API responses)
- Large package ecosystem (npm)
- Easy MongoDB integration

**Why Express?**
- Lightweight, unopinionated
- Industry standard
- Extensive middleware support

### AI Service: Python + Flask

**Why Python?**
- Best ML/AI library ecosystem
- Sentence Transformers, CLIP available
- NumPy for vector operations
- Easy PDF/document processing

**Why separate service?**
- Python ≠ JavaScript (different strengths)
- Independent scaling (CPU-heavy AI ops)
- Easy to swap models without touching backend

### Database: MongoDB Atlas

**Why MongoDB?**
- Native JSON/document storage
- Flexible schema (no migrations)
- Vector search support (M10+)
- Free tier for development
- Aggregation pipelines for complex queries

### Embedding Model: all-MiniLM-L6-v2

**Why this model?**
- Fast (2 seconds/document)
- Good accuracy (84% on benchmarks)
- Small size (384 dimensions, 80MB)
- Multilingual support

**Alternatives considered:**
- OpenAI embeddings (costs money, API dependency)
- all-mpnet-base-v2 (768D, slower but more accurate)
- Custom trained model (requires training data)

---

## Vector Search Implementation

### Free Tier (M0) - Current Implementation
```javascript
// backend/utils/vectorSearch.js

function cosineSimilarity(vecA, vecB) {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function performHybridSearch(query, semanticWeight) {
  // 1. Get query embedding from AI service
  const queryVector = await getTextEmbedding(query);
  
  // 2. Fetch all documents
  const docs = await Document.find().limit(300).lean();
  
  // 3. Calculate scores
  const results = docs.map(doc => {
    const semantic = cosineSimilarity(queryVector, doc.embedding) * 100;
    const keyword = calculateKeywordScore(query, doc);
    const combined = (semantic * semanticWeight) + (keyword * (1 - semanticWeight));
    
    return {
      ...doc,
      score: combined,
      semanticScore: semantic,
      keywordScore: keyword
    };
  });
  
  // 4. Sort and return top results
  return results.sort((a, b) => b.score - a.score).slice(0, 10);
}
```

**Complexity:** O(N) where N = document count  
**Performance:** <600ms for 109 documents  
**Limit:** Efficient up to ~10,000 documents

### Paid Tier (M10+) - Production Implementation
```javascript
// Same file, enable this code block:

async function performHybridSearch(query, semanticWeight) {
  const queryVector = await getTextEmbedding(query);
  
  // Use MongoDB's $vectorSearch aggregation
  const results = await Document.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector: queryVector,
        numCandidates: 100,
        limit: 50
      }
    },
    {
      $addFields: {
        semanticScore: { $multiply: ["$score", 100] }
      }
    }
  ]);
  
  // Add keyword scores and re-rank
  // ... (same hybrid logic)
}
```

**Complexity:** O(log N) with vector index  
**Performance:** <100ms for millions of documents  
**Limit:** Scales to billions

---

## Scalability Considerations

### Current Bottlenecks (Free Tier)

1. **Vector Search**: O(N) complexity
   - **Solution**: Upgrade to M10+ for O(log N)

2. **Embedding Generation**: 2 seconds/document
   - **Solution**: Batch processing, background workers

3. **Memory**: Loads 300 docs into memory
   - **Solution**: Streaming, pagination

### Scaling to 1M+ Documents

**Infrastructure:**
- **Backend**: 3+ Node.js instances (load balanced)
- **AI Service**: 2+ Python workers (queue-based)
- **Database**: M10+ cluster (3 nodes, replica set)
- **Cache**: Redis for frequent queries

**Architecture changes:**
- Background job queue (Bull/RabbitMQ) for uploads
- CDN for frontend assets
- Elasticsearch for full-text search backup
- Monitoring (DataDog, Prometheus)

---

## Security Architecture

### Current (MVP)

- ✅ Environment variables (.env)
- ✅ CORS configuration
- ✅ Input validation
- ✅ MongoDB connection encryption

### Production Additions
```javascript
// JWT Authentication
const jwt = require('jsonwebtoken');

app.post('/api/search', authMiddleware, async (req, res) => {
  const userId = req.user.id;
  // ... search logic
});

// Rate Limiting
const rateLimit = require('express-rate-limit');

const searchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each user to 100 requests per window
});

app.use('/api/search', searchLimiter);

// Input Sanitization
const { body, validationResult } = require('express-validator');

app.post('/api/search', [
  body('query').trim().escape().isLength({ min: 1, max: 500 }),
  body('semanticWeight').isFloat({ min: 0, max: 1 })
], (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  // ... search logic
});
```

---

## Deployment Architecture

### Development (Current)
```
Localhost:
- Frontend: http://localhost:5173 (Vite dev server)
- Backend: http://localhost:5000 (Node.js)
- AI Service: http://localhost:5001 (Flask)
- Database: MongoDB Atlas (cloud)
```

### Production (Recommended)
```
Cloud Provider (AWS/GCP/Azure):

┌─────────────────────────────────────────┐
│  CDN (CloudFlare/CloudFront)           │
│  • Static frontend assets cached        │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Load Balancer (ALB/NGINX)             │
└──┬────────┬────────┬────────────────────┘
   │        │        │
   ▼        ▼        ▼
┌─────┐  ┌─────┐  ┌─────┐
│ API │  │ API │  │ API │  (Node.js containers)
│  1  │  │  2  │  │  3  │
└──┬──┘  └──┬──┘  └──┬──┘
   │        │        │
   └────────┴────────┘
            │
     ┌──────┴──────┐
     │             │
     ▼             ▼
┌─────────┐  ┌──────────────┐
│   AI    │  │   MongoDB    │
│ Service │  │   Atlas      │
│ (K8s)   │  │   M10+       │
└─────────┘  └──────────────┘
```

**Services:**
- Frontend: Vercel/Netlify (auto-deploy from GitHub)
- Backend: AWS ECS / Google Cloud Run (containerized)
- AI Service: Kubernetes cluster (auto-scaling)
- Database: MongoDB Atlas M10+ (multi-region)

---

## Performance Optimization

### Current Optimizations

1. **Embedding Caching**: Store embeddings in DB (don't regenerate)
2. **Batch Processing**: Process multiple documents in one request
3. **Lazy Loading**: Frontend loads results progressively
4. **Debounced Search**: Wait for user to stop typing

### Future Optimizations

1. **Query Caching**: Redis cache for popular queries
2. **CDN**: Cache frontend assets globally
3. **Connection Pooling**: Reuse MongoDB connections
4. **Horizontal Scaling**: Add more AI service workers
5. **Approximate KNN**: Trade accuracy for 10x speed (FAISS, Annoy)

---

## Monitoring & Observability

### Metrics to Track (Production)

**Application Metrics:**
- Search latency (P50, P95, P99)
- Embedding generation time
- Database query performance
- Error rates by endpoint

**Business Metrics:**
- Searches per day
- Upload count
- User feedback ratio (relevant/not relevant)
- Most searched terms

**Infrastructure Metrics:**
- CPU/Memory usage
- Request throughput (req/sec)
- Database connections
- AI service queue depth

### Tools

- **APM**: New Relic, DataDog
- **Logging**: Winston → CloudWatch/Stackdriver
- **Tracing**: OpenTelemetry
- **Alerting**: PagerDuty for critical issues

---

## Future Enhancements

1. **Multi-Language Support**: Use mBERT or XLM-RoBERTa
2. **Custom Embeddings**: Fine-tune model on user feedback
3. **Query Expansion**: Add synonyms automatically
4. **Cross-Encoder Re-Ranking**: 2-stage search for better accuracy
5. **GraphRAG**: Add knowledge graph for concept relationships
6. **Streaming Search**: Show results as they're found
7. **Voice Search**: Speech-to-text integration

---

## Conclusion

SemantiQ demonstrates production-ready architecture with:
- ✅ Clear separation of concerns (microservices)
- ✅ Scalable design (ready for M10+ upgrade)
- ✅ Modern tech stack (React, Node, Python, MongoDB)
- ✅ Performance optimizations (caching, batching)
- ✅ Security considerations (validation, encryption)

The architecture balances **simplicity** (easy to understand) with **sophistication** (production patterns), making it ideal for both hackathon demonstration and real-world deployment.