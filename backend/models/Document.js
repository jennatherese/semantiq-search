const mongoose = require('mongoose');

/**
 * Schema for individual document chunks (used for long texts split into segments)
 */
const chunkSchema = new mongoose.Schema({
  text: { type: String, required: true },
  embedding: { type: [Number], required: true }, // 384-dim MiniLM vector
  chunkIndex: { type: Number, default: 0 }
}, { _id: false });

/**
 * Main Document schema storing content, embeddings, and metadata
 */
const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  content: {
    type: String,
    required: true
  },
  // Full-document embedding (384 dimensions for all-MiniLM-L6-v2)
  embedding: {
    type: [Number],
    required: true,
    validate: {
      validator: (arr) => arr.length === 384,
      message: 'Embedding must have exactly 384 dimensions'
    }
  },
  // CLIP embedding for image search (512 dimensions)
  clipEmbedding: {
    type: [Number],
    default: []
  },
  metadata: {
    category: {
      type: String,
      default: 'general',
      lowercase: true,
      trim: true
    },
    tags: {
      type: [String],
      default: []
    },
    uploadDate: {
      type: Date,
      default: Date.now
    },
    fileType: {
      type: String,
      enum: ['pdf', 'json', 'csv', 'txt', 'text', 'arxiv', 'wikipedia', 'web'],
      default: 'text'
    },
    language: {
      type: String,
      default: 'en'
    },
    fileSize: {
      type: Number,
      default: 0
    },
    originalFileName: {
      type: String,
      default: ''
    }
  },
  // Document split into chunks for more precise search on long texts
  chunks: {
    type: [chunkSchema],
    default: []
  }
}, {
  timestamps: true, // adds createdAt, updatedAt
  collection: 'documents'
});

// Text index for hybrid keyword search
documentSchema.index({ title: 'text', content: 'text', 'metadata.tags': 'text' });

// Index on metadata fields for filtering
documentSchema.index({ 'metadata.category': 1 });
documentSchema.index({ 'metadata.uploadDate': -1 });
documentSchema.index({ 'metadata.fileType': 1 });

module.exports = mongoose.model('Document', documentSchema);