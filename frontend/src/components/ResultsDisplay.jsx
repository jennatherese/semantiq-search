import { useState } from 'react';
import { ThumbsUp, ThumbsDown, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import axios from 'axios';

const ResultsDisplay = ({ results, searchId, onFeedback }) => {
  const [expandedIds, setExpandedIds] = useState(new Set());
  const [feedbackGiven, setFeedbackGiven] = useState({});

  const toggleExpand = (id) => {
    setExpandedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const handleFeedback = async (docId, relevant) => {
    const sid = searchId || results[0]?.searchId;
    if (!sid) return;
    try {
      const BASE_URL = import.meta.env.VITE_API_URL || '/api';
      await axios.post(`${BASE_URL}/search/feedback`, {
        searchId: sid,
        documentId: docId,
        relevant
      });
      setFeedbackGiven(prev => ({ ...prev, [docId]: relevant ? 'up' : 'down' }));
      if (onFeedback) onFeedback(docId, sid, relevant);
    } catch (err) {
      console.error('Feedback error:', err);
    }
  };

  if (!results || results.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-800 rounded-full mb-4">
          <svg className="w-8 h-8 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-gray-400 text-lg">No results found for your query</p>
        <p className="text-gray-500 text-sm mt-2">Try different keywords or adjust the search filters.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {results.map((result) => {
        const isExpanded = expandedIds.has(result._id);
        const fullText = result.content || result.snippet || '';
        const displayContent = isExpanded ? fullText : fullText.replace(/\.\.\.$/, '');
        const feedbackState = feedbackGiven[result._id];

        return (
          <div
            key={result._id}
            className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-gray-700 hover:border-purple-500/50 transition-all duration-300"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-white mb-2 leading-tight">
                  {result.title}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400">
                  {result.metadata?.fileType && (
                    <span className="px-2 py-1 bg-gray-700 rounded text-xs uppercase font-medium">
                      {result.metadata.fileType}
                    </span>
                  )}
                  {result.metadata?.category && (
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                      {result.metadata.category}
                    </span>
                  )}
                  {result.metadata?.uploadDate && (
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {new Date(result.metadata.uploadDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>

              {/* Match Score */}
              <div className="flex flex-col items-end gap-2">
                <div className={`text-3xl font-bold ${
                  result.score >= 70 ? 'text-green-400' :
                  result.score >= 50 ? 'text-yellow-400' :
                  'text-orange-400'
                }`}>
                  {result.score}%
                </div>
                <span className="text-xs text-gray-500">match</span>
              </div>
            </div>

            {/* Score Breakdown - only show if scores exist */}
            {(result.semanticScore > 0 || result.keywordScore > 0) && (
              <div className="flex gap-4 mb-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                  <span className="text-gray-400">Semantic:</span>
                  <span className="text-blue-400 font-semibold">{result.semanticScore}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                  <span className="text-gray-400">Keyword:</span>
                  <span className="text-purple-400 font-semibold">{result.keywordScore}%</span>
                </div>
              </div>
            )}

            {/* Content */}
            <div className="mb-4">
              <p className="text-gray-300 leading-relaxed">
                {displayContent}
              </p>
              {fullText.length > 300 && (
                <button
                  onClick={() => toggleExpand(result._id)}
                  className="mt-2 flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300 transition-colors"
                >
                  {isExpanded ? (
                    <><ChevronUp className="w-4 h-4" />Show less</>
                  ) : (
                    <><ChevronDown className="w-4 h-4" />Read full content</>
                  )}
                </button>
              )}
            </div>

            {/* Tags */}
            {result.metadata?.tags && result.metadata.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {result.metadata.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 bg-gray-700/50 text-purple-300 text-xs rounded-full border border-purple-500/30"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-700">
              <div className="flex gap-2">
                <button
                  onClick={() => handleFeedback(result._id, true)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    feedbackState === 'up'
                      ? 'bg-green-500/30 text-green-400'
                      : 'bg-gray-700/50 hover:bg-green-500/20 text-gray-400 hover:text-green-400'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  <span className="text-sm">Relevant</span>
                </button>
                <button
                  onClick={() => handleFeedback(result._id, false)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    feedbackState === 'down'
                      ? 'bg-red-500/30 text-red-400'
                      : 'bg-gray-700/50 hover:bg-red-500/20 text-gray-400 hover:text-red-400'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                  <span className="text-sm">Not Relevant</span>
                </button>
              </div>
              {result.metadata?.source && (
                <a
                  href={result.metadata.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-400 hover:text-purple-400 transition-colors"
                >
                  <span>View Source</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ResultsDisplay;