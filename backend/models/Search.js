const mongoose = require('mongoose');

/**
 * Schema to track individual relevance feedback (thumbs up/down)
 */
const feedbackSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  relevant: {
    type: Boolean,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

/**
 * Schema for tracking search queries and analytics
 */
const searchSchema = new mongoose.Schema({
  query: {
    type: String,
    required: true,
    trim: true
  },
  queryType: {
    type: String,
    enum: ['text', 'image', 'hybrid'],
    default: 'text'
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  resultsCount: {
    type: Number,
    default: 0
  },
  avgSimilarity: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  // Filters applied during this search
  filters: {
    category: { type: String, default: null },
    dateFrom: { type: Date, default: null },
    dateTo: { type: Date, default: null },
    tags: { type: [String], default: [] }
  },
  // Weights used for hybrid search
  hybridWeights: {
    semantic: { type: Number, default: 0.7 },
    keyword: { type: Number, default: 0.3 }
  },
  // User relevance feedback for results
  feedback: {
    type: [feedbackSchema],
    default: []
  },
  // Latency in milliseconds
  latencyMs: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  collection: 'searches'
});

// Index for time-based analytics queries
searchSchema.index({ timestamp: -1 });
searchSchema.index({ query: 'text' });

module.exports = mongoose.model('Search', searchSchema);
