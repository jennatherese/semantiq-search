const express = require('express');
const router = express.Router();
const Document = require('../models/Document');
const Search = require('../models/Search');
const { getTextEmbedding, performHybridSearch } = require('../utils/vectorSearch');
const upload = require('../middleware/upload');

// POST /api/search - Semantic/hybrid search
router.post('/', async (req, res) => {
  try {
    const { query, semanticWeight = 0.7, limit = 10, filters = {} } = req.body;

    if (!query || query.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Query is required'
      });
    }

    const startTime = Date.now();

    const queryEmbedding = await getTextEmbedding(query);

    const results = await performHybridSearch(
      Document,
      queryEmbedding,
      query,
      filters,
      limit,
      semanticWeight
    );

    const formattedResults = results.map(doc => ({
      _id: doc._id,
      title: doc.title,
      snippet: doc.content ? doc.content.substring(0, 500) : '',
      content: doc.content || '',
      metadata: doc.metadata || {},
      score: Math.round(doc.score || 0),
      semanticScore: Math.round(doc.semanticScore || 0),
      keywordScore: Math.round(doc.keywordScore || 0)
    }));

    const latencyMs = Date.now() - startTime;
    const avgSimilarity = formattedResults.length > 0
      ? formattedResults.reduce((sum, r) => sum + r.score, 0) / formattedResults.length
      : 0;

    const searchRecord = new Search({
      query,
      timestamp: new Date(),
      resultsCount: formattedResults.length,
      avgSimilarity: avgSimilarity,
      feedback: []
    });
    await searchRecord.save();

    res.json({
      success: true,
      query,
      results: formattedResults,
      meta: {
        total: formattedResults.length,
        searchId: searchRecord._id,
        latencyMs,
        semanticWeight
      }
    });

  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST /api/search/image - Image-based semantic search
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No image uploaded.' });

    const fs2 = require('fs');
    const axios = require('axios');
    const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

    const form = new (require('form-data'))();
    form.append('image', fs2.createReadStream(req.file.path), { filename: req.file.originalname });

    const r = await axios.post(`${AI_SERVICE_URL}/embed-image`, form, {
      headers: form.getHeaders(),
      timeout: 120000
    });

    const img = r.data.embedding;
    fs2.unlink(req.file.path, () => { });

    const docs = await Document.find({}).select('title content clipEmbedding metadata');
    const results = docs
      .filter(d => d.clipEmbedding && d.clipEmbedding.length > 0)
      .map(d => {
        const dot = d.clipEmbedding.reduce((s, v, i) => s + v * img[i], 0);
        const mD = Math.sqrt(d.clipEmbedding.reduce((s, v) => s + v * v, 0));
        const mI = Math.sqrt(img.reduce((s, v) => s + v * v, 0));
        return {
          _id: d._id,
          title: d.title,
          snippet: (d.content || '').substring(0, 500),
          content: (d.content || ''),
          metadata: d.metadata || {},
          score: Math.round((dot / (mD * mI)) * 100)
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    const searchRecord = new Search({
      query: '[image-search]',
      timestamp: new Date(),
      resultsCount: results.length,
      avgSimilarity: results.length > 0 ? results.reduce((s, r) => s + r.score, 0) / results.length : 0,
      feedback: []
    });
    await searchRecord.save();

    res.json({ success: true, results, meta: { searchId: searchRecord._id } });

  } catch (error) {
    console.error('Image search error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/search/feedback - Record relevance feedback
router.post('/feedback', async (req, res) => {
  try {
    const { searchId, documentId, relevant } = req.body;

    if (!searchId || !documentId || typeof relevant !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'searchId, documentId, and relevant (boolean) are required'
      });
    }

    const search = await Search.findById(searchId);
    if (!search) {
      return res.status(404).json({
        success: false,
        error: 'Search not found'
      });
    }

    const existingFeedbackIndex = search.feedback.findIndex(
      f => f.documentId.toString() === documentId
    );

    if (existingFeedbackIndex >= 0) {
      search.feedback[existingFeedbackIndex].relevant = relevant;
    } else {
      search.feedback.push({ documentId, relevant });
    }

    await search.save();

    res.json({ success: true, message: 'Feedback recorded' });

  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;