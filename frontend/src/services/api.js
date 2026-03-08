/**
 * api.js
 * Centralized API client for the Semantic Search backend.
 * All axios calls go through here for consistent error handling.
 */

import axios from 'axios';

// In production, update VITE_API_URL in a .env file
const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000, // 60s for large document uploads
  headers: {
    'Content-Type': 'application/json'
  }
});

// ── Response interceptor: normalize error messages ─────────────────────────
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.error ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(message));
  }
);

// ── Search ──────────────────────────────────────────────────────────────────

/**
 * Perform a semantic/hybrid text search.
 * @param {string} query
 * @param {object} filters - { category, dateFrom, dateTo, tags }
 * @param {number} limit
 * @param {number} semanticWeight - 0 to 1
 */
export const search = (query, filters = {}, limit = 10, semanticWeight = 0.7) =>
  api.post('/search', { query, filters, limit, semanticWeight });

/**
 * Submit relevance feedback for a search result.
 * @param {string} searchId
 * @param {string} documentId
 * @param {boolean} relevant
 */
export const submitFeedback = (searchId, documentId, relevant) =>
  api.post('/search/feedback', { searchId, documentId, relevant });

// ── Documents ───────────────────────────────────────────────────────────────

/**
 * List documents with optional filters.
 * @param {object} params - { page, limit, category, fileType, search }
 */
export const getDocuments = (params = {}) =>
  api.get('/documents', { params });

/**
 * Fetch a single document by ID.
 * @param {string} id
 */
export const getDocument = (id) =>
  api.get(`/documents/${id}`);

/**
 * Upload a single document file.
 * @param {File} file
 * @param {string} category
 * @param {string} tags - comma-separated
 * @param {function} onProgress - progress callback(percent)
 */
export const uploadDocument = (file, category = 'general', tags = '', onProgress) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('category', category);
  formData.append('tags', tags);

  return api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress
      ? (e) => onProgress(Math.round((e.loaded * 100) / e.total))
      : undefined
  });
};

/**
 * Batch upload multiple document files.
 * @param {File[]} files
 * @param {string} category
 * @param {string} tags
 */
export const uploadBatch = (files, category = 'general', tags = '') => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  formData.append('category', category);
  formData.append('tags', tags);

  return api.post('/documents/batch', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000 // 2 min for batch
  });
};

/**
 * Delete a document by ID.
 * @param {string} id
 */
export const deleteDocument = (id) =>
  api.delete(`/documents/${id}`);

// ── Analytics ───────────────────────────────────────────────────────────────

/**
 * Fetch analytics dashboard data.
 * @param {number} days - lookback period (default 30)
 */
export const getAnalytics = (days = 30) =>
  api.get('/analytics', { params: { days } });
