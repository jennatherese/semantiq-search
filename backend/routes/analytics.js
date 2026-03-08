const express = require('express');
const router = express.Router();
const Search = require('../models/Search');
const Document = require('../models/Document');

/**
 * GET /api/analytics
 * Returns aggregated analytics data for the dashboard.
 */
router.get('/', async (req, res, next) => {
  try {
    const { days = 30 } = req.query;
    const since = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    const [
      totalSearches,
      totalDocuments,
      avgSimilarityAgg,
      topQueries,
      searchesByDay,
      documentsByCategory,
      feedbackStats,
      recentSearches
    ] = await Promise.all([
      // Total searches in period
      Search.countDocuments({ timestamp: { $gte: since } }),

      // Total documents in DB
      Document.countDocuments({}),

      // Average similarity across all searches
      Search.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $group: { _id: null, avg: { $avg: '$avgSimilarity' } } }
      ]),

      // Top 10 most frequent queries
      Search.aggregate([
        { $match: { timestamp: { $gte: since }, query: { $ne: '[image-search]' } } },
        { $group: { _id: '$query', count: { $sum: 1 }, avgSimilarity: { $avg: '$avgSimilarity' } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Searches per day for trend chart
      Search.aggregate([
        { $match: { timestamp: { $gte: since } } },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$timestamp' }
            },
            count: { $sum: 1 },
            avgSimilarity: { $avg: '$avgSimilarity' },
            avgLatency: { $avg: '$latencyMs' }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Documents by category
      Document.aggregate([
        { $group: { _id: '$metadata.category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Feedback: relevant vs not-relevant counts
      Search.aggregate([
        { $match: { timestamp: { $gte: since } } },
        { $unwind: { path: '$feedback', preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: '$feedback.relevant',
            count: { $sum: 1 }
          }
        }
      ]),

      // 10 most recent searches
      Search.find({ timestamp: { $gte: since } })
        .select('query timestamp resultsCount avgSimilarity queryType latencyMs')
        .sort({ timestamp: -1 })
        .limit(10)
    ]);

    // Format feedback stats
    const feedbackFormatted = {
      relevant: feedbackStats.find((f) => f._id === true)?.count || 0,
      notRelevant: feedbackStats.find((f) => f._id === false)?.count || 0
    };

    res.json({
      success: true,
      period: { days: parseInt(days), since },
      summary: {
        totalSearches,
        totalDocuments,
        avgSimilarity: parseFloat(((avgSimilarityAgg[0]?.avg || 0) * 100).toFixed(1)),
        feedbackTotal: feedbackFormatted.relevant + feedbackFormatted.notRelevant
      },
      topQueries: topQueries.map((q) => ({
        query: q._id,
        count: q.count,
        avgSimilarity: parseFloat((q.avgSimilarity * 100).toFixed(1))
      })),
      searchesByDay: searchesByDay.map((d) => ({
        date: d._id,
        count: d.count,
        avgSimilarity: parseFloat((d.avgSimilarity * 100).toFixed(1)),
        avgLatency: Math.round(d.avgLatency)
      })),
      documentsByCategory: documentsByCategory.map((c) => ({
        category: c._id || 'general',
        count: c.count
      })),
      feedback: feedbackFormatted,
      recentSearches
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
