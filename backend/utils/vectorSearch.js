const axios = require('axios');
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

async function getTextEmbedding(text) {
  const response = await axios.post(`${AI_SERVICE_URL}/embed`, { text }, { timeout: 30000 });
  return response.data.embedding;
}

function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0, normA = 0, normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dotProduct / denom;
}

function calculateKeywordScore(queryText, doc) {
  const queryWords = queryText.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  if (queryWords.length === 0) return 0;
  const title = (doc.title || '').toLowerCase();
  const content = (doc.content || '').toLowerCase();
  let titleMatches = 0, contentMatches = 0;
  queryWords.forEach(word => {
    if (title.includes(word)) titleMatches++;
    if (content.includes(word)) contentMatches++;
  });
  const titleScore = (titleMatches / queryWords.length) * 100;
  const contentScore = (contentMatches / queryWords.length) * 50;
  return Math.min(titleScore + contentScore, 100);
}

// Get feedback boost for a document based on past relevant feedback
async function getFeedbackBoosts(SearchModel, docIds) {
  try {
    const recentSearches = await SearchModel.find({
      'feedback.documentId': { $in: docIds },
      timestamp: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // last 7 days
    }).lean();

    const boosts = {};
    recentSearches.forEach(search => {
      search.feedback.forEach(fb => {
        const id = fb.documentId.toString();
        if (!boosts[id]) boosts[id] = 0;
        boosts[id] += fb.relevant ? 1 : -1;
      });
    });
    return boosts;
  } catch (e) {
    return {};
  }
}

async function performHybridSearch(DocumentModel, queryEmbedding, queryText, filters = {}, limit = 10, semanticWeight = 0.7) {
  console.log(`[Search] Query: "${queryText}", Semantic Weight: ${semanticWeight}`);

  const keywordWeight = 1 - semanticWeight;

  // Build filter
  const mongoFilter = {};
  if (filters.category) mongoFilter['metadata.category'] = filters.category;
  if (filters.tags && filters.tags.length > 0) mongoFilter['metadata.tags'] = { $in: filters.tags };
  if (filters.dateFrom || filters.dateTo) {
    mongoFilter['metadata.uploadDate'] = {};
    if (filters.dateFrom) mongoFilter['metadata.uploadDate']['$gte'] = new Date(filters.dateFrom);
    if (filters.dateTo) mongoFilter['metadata.uploadDate']['$lte'] = new Date(filters.dateTo);
  }

  // Get documents
  const docs = await DocumentModel.find(mongoFilter).limit(300).lean();
  if (docs.length === 0) return [];

  // Get feedback boosts
  let feedbackBoosts = {};
  try {
    const Search = require('../models/Search');
    const docIds = docs.map(d => d._id);
    feedbackBoosts = await getFeedbackBoosts(Search, docIds);
  } catch (e) {}

  // Calculate scores
  const results = docs.map(doc => {
    const semanticSimilarity = cosineSimilarity(queryEmbedding, doc.embedding || []);
    const semanticScore = Math.min(Math.pow(semanticSimilarity, 0.7) * 100, 100);
    const keywordScore = calculateKeywordScore(queryText, doc);
    let combinedScore = (semanticScore * semanticWeight) + (keywordScore * keywordWeight);

    // Apply feedback boost (+5 per relevant, -5 per irrelevant, capped)
    const boost = feedbackBoosts[doc._id.toString()] || 0;
    combinedScore = Math.min(Math.max(combinedScore + (boost * 5), 0), 100);

    return {
      ...doc,
      score: Math.round(combinedScore),
      semanticScore: Math.round(semanticScore),
      keywordScore: Math.round(keywordScore)
    };
  });

  results.sort((a, b) => b.score - a.score);
  const topResults = results.slice(0, limit);

  console.log(`[Search] Top result: "${topResults[0]?.title?.substring(0, 50)}..." - Match: ${topResults[0]?.score}%, Semantic: ${topResults[0]?.semanticScore}%, Keyword: ${topResults[0]?.keywordScore}%`);

  return topResults;
}

async function performVectorSearch(DocumentModel, queryEmbedding, filters = {}, limit = 10) {
  return performHybridSearch(DocumentModel, queryEmbedding, '', filters, limit, 1.0);
}

async function performKeywordSearch(DocumentModel, queryText, filters = {}, limit = 10) {
  return performHybridSearch(DocumentModel, [], queryText, filters, limit, 0.0);
}

function buildMongoFilter(filters = {}) {
  const filter = {};
  if (filters.category) filter['metadata.category'] = filters.category;
  if (filters.tags && filters.tags.length > 0) filter['metadata.tags'] = { $in: filters.tags };
  return filter;
}

module.exports = {
  getTextEmbedding,
  performVectorSearch,
  performHybridSearch,
  performKeywordSearch,
  buildMongoFilter
};