import { useState, useRef } from 'react';
import { Search, X, Sliders, Sparkles } from 'lucide-react';

export default function SearchBar({ onSearch, loading, showFilters, onToggleFilters }) {
  const [query, setQuery] = useState('');
  const [semanticWeight, setSemanticWeight] = useState(0.7);
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed && !loading) {
      onSearch(trimmed, semanticWeight);
    }
  };

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  const weightLabel = semanticWeight >= 0.8
    ? 'Semantic'
    : semanticWeight <= 0.3
    ? 'Keyword'
    : 'Hybrid';

  return (
    <div className="w-full max-w-4xl mx-auto space-y-5">
      {/* Main Search Input */}
      <form onSubmit={handleSubmit} className="relative group">
        <div className={`
          flex items-center gap-4 px-6 py-4
          bg-navy-600/40 backdrop-blur-xl
          border-2 rounded-2xl
          transition-all duration-300 shadow-xl
          ${loading 
            ? 'border-primary-500/50 shadow-primary-500/20' 
            : 'border-ocean-700/50 hover:border-ocean-600 focus-within:border-primary-500/70 focus-within:shadow-primary-500/20'
          }
        `}>
          <Search
            className={`w-6 h-6 flex-shrink-0 transition-all duration-300 ${
              loading ? 'text-primary-400 animate-pulse' : 'text-ocean-300'
            }`}
          />
          
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search with natural language..."
            disabled={loading}
            className="flex-1 bg-transparent text-white text-lg placeholder-ocean-400 focus:outline-none disabled:opacity-50 font-medium"
          />
          
          {query && !loading && (
            <button
              type="button"
              onClick={handleClear}
              className="p-2 text-ocean-300 hover:text-white hover:bg-navy-700 rounded-lg transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          )}
          
          <button
            type="button"
            onClick={onToggleFilters}
            className={`
              p-2.5 rounded-xl transition-all duration-300
              ${showFilters 
                ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30' 
                : 'text-ocean-300 hover:bg-navy-700 hover:text-white'
              }
            `}
            title="Toggle filters"
          >
            <Sliders className="w-5 h-5" />
          </button>
          
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className={`
              px-6 py-3 rounded-xl font-semibold text-sm
              transition-all duration-300 flex items-center gap-2
              ${query.trim() && !loading
                ? 'bg-gradient-teal text-white shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 hover:scale-105'
                : 'bg-navy-700 text-ocean-400 cursor-not-allowed'
              }
            `}
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Searching...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Search
              </>
            )}
          </button>
        </div>
      </form>

      {/* Hybrid Search Slider */}
      <div className="flex items-center gap-4 px-2">
        <span className="text-sm font-medium text-ocean-300 w-20 text-right">Keyword</span>
        
        <div className="flex-1 relative h-3">
          <div className="absolute inset-0 bg-gradient-to-r from-ocean-600 via-primary-500 to-accent-500 rounded-full opacity-30" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={semanticWeight}
            onChange={(e) => setSemanticWeight(parseFloat(e.target.value))}
            className="relative w-full h-3 appearance-none cursor-pointer bg-transparent
                       [&::-webkit-slider-thumb]:appearance-none
                       [&::-webkit-slider-thumb]:w-7
                       [&::-webkit-slider-thumb]:h-7
                       [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-white
                       [&::-webkit-slider-thumb]:shadow-lg
                       [&::-webkit-slider-thumb]:shadow-primary-500/50
                       [&::-webkit-slider-thumb]:border-4
                       [&::-webkit-slider-thumb]:border-primary-500
                       [&::-webkit-slider-thumb]:cursor-pointer
                       [&::-webkit-slider-thumb]:transition-all
                       [&::-webkit-slider-thumb]:hover:scale-110"
          />
        </div>
        
        <span className="text-sm font-medium text-ocean-300 w-20">Semantic</span>
        
        <span className={`
          text-sm font-bold px-4 py-2 rounded-full min-w-[90px] text-center
          transition-all duration-300
          ${weightLabel === 'Semantic' && 'bg-accent-500/20 text-accent-400 shadow-lg shadow-accent-500/20'}
          ${weightLabel === 'Keyword' && 'bg-ocean-500/20 text-ocean-400 shadow-lg shadow-ocean-500/20'}
          ${weightLabel === 'Hybrid' && 'bg-primary-500/20 text-primary-400 shadow-lg shadow-primary-500/20'}
        `}>
          {weightLabel}
        </span>
      </div>
    </div>
  );
}