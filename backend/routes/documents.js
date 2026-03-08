const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const Document = require('../models/Document');
const upload = require('../middleware/upload');

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

/**
 * GET /api/documents
 * List all documents with optional filtering and pagination.
 */
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      fileType,
      search
    } = req.query;

    const filter = {};
    if (category) filter['metadata.category'] = category.toLowerCase();
    if (fileType) filter['metadata.fileType'] = fileType.toLowerCase();
    if (search) filter.$text = { $search: search };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [documents, total] = await Promise.all([
      Document.find(filter)
        .select('-embedding -chunks') // exclude large fields for list view
        .sort({ 'metadata.uploadDate': -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Document.countDocuments(filter)
    ]);

    res.json({
      success: true,
      documents,
      meta: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/documents/:id
 * Get a single document by ID (without embedding for performance).
 */
router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id).select('-embedding -chunks');
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found.' });
    }
    res.json({ success: true, document: doc });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/documents/upload
 * Upload and process a single document file.
 * Sends file to Python AI service for text extraction + embedding generation.
 */
router.post('/upload', upload.single('file'), async (req, res, next) => {
  let filePath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded.' });
    }

    filePath = req.file.path;
    const ext = path.extname(req.file.originalname).replace('.', '').toLowerCase();
    const category = (req.body.category || 'general').toLowerCase().trim();
    const tags = req.body.tags
      ? req.body.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
      : [];

    // Send file to Python AI service for processing (text extraction + embedding)
    const form = new (require('form-data'))();
    form.append('file', fs.createReadStream(filePath), {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });
    form.append('file_type', ext);

    const processResponse = await axios.post(`${AI_SERVICE_URL}/process-document`, form, {
      headers: form.getHeaders(),
      timeout: 60000 // 60s for large files
    });

    const { title, content, embedding, chunks } = processResponse.data;

    if (!embedding || embedding.length !== 384) {
      throw new Error('AI service returned invalid embedding.');
    }

    // Save to MongoDB
    const document = await Document.create({
      title: title || req.file.originalname,
      content,
      embedding,
      chunks,
      metadata: {
        category,
        tags,
        fileType: ext,
        fileSize: req.file.size,
        originalFileName: req.file.originalname,
        language: processResponse.data.language || 'en'
      }
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded and processed successfully.',
      document: {
        _id: document._id,
        title: document.title,
        metadata: document.metadata,
        chunksCount: document.chunks.length
      }
    });
  } catch (err) {
    next(err);
  } finally {
    // Always clean up temp upload
    if (filePath && fs.existsSync(filePath)) {
      fs.unlink(filePath, () => {});
    }
  }
});

/**
 * POST /api/documents/batch
 * Batch upload multiple documents at once.
 */
router.post('/batch', upload.array('files', 10), async (req, res, next) => {
  const results = { success: [], failed: [] };

  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, error: 'No files uploaded.' });
  }

  const category = (req.body.category || 'general').toLowerCase().trim();
  const tags = req.body.tags
    ? req.body.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
    : [];

  // Process files sequentially to avoid overwhelming the AI service
  for (const file of req.files) {
    try {
      const ext = path.extname(file.originalname).replace('.', '').toLowerCase();
      const form = new (require('form-data'))();
      form.append('file', fs.createReadStream(file.path), {
        filename: file.originalname,
        contentType: file.mimetype
      });
      form.append('file_type', ext);

      const processResponse = await axios.post(`${AI_SERVICE_URL}/process-document`, form, {
        headers: form.getHeaders(),
        timeout: 60000
      });

      const { title, content, embedding, chunks } = processResponse.data;

      const document = await Document.create({
        title: title || file.originalname,
        content,
        embedding,
        chunks,
        metadata: { category, tags, fileType: ext, fileSize: file.size, originalFileName: file.originalname }
      });

      results.success.push({ filename: file.originalname, _id: document._id });
    } catch (err) {
      results.failed.push({ filename: file.originalname, error: err.message });
    } finally {
      if (fs.existsSync(file.path)) fs.unlink(file.path, () => {});
    }
  }

  res.json({
    success: true,
    message: `Processed ${results.success.length} of ${req.files.length} files.`,
    results
  });
});

/**
 * DELETE /api/documents/:id
 * Delete a document by ID.
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const doc = await Document.findByIdAndDelete(req.params.id);
    if (!doc) {
      return res.status(404).json({ success: false, error: 'Document not found.' });
    }
    res.json({ success: true, message: 'Document deleted.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
