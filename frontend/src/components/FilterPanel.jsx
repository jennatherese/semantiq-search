import { useState, useCallback } from 'react';
import { Tag, Calendar, Filter, X, ChevronDown } from 'lucide-react';

/**
 * FilterPanel - Sidebar panel for applying search filters.
 *
 * Props:
 *   filters     - { category, dateFrom, dateTo, tags }
 *   onChange    - callback(updatedFilters)
 *   onClear     - callback to clear all filters
 */

const CATEGORIES = ['general', 'research', 'legal', 'finance', 'technology', 'medical', 'education'];

export default function FilterPanel({ filters, onChange, onClear }) {
  const [tagInput, setTagInput] = useState('');

  const update = (key, value) => onChange({ ...filters, [key]: value });

  const addTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !filters.tags?.includes(tag)) {
      update('tags', [...(filters.tags || []), tag]);
    }
    setTagInput('');
  };

  const removeTag = (tag) => {
    update('tags', (filters.tags || []).filter((t) => t !== tag));
  };

  const hasFilters =
    filters.category || filters.dateFrom || filters.dateTo || filters.tags?.length > 0;

  return (
    <div className="glass-card p-5 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-white/80">
          <Filter size={15} />
          Filters
          {hasFilters && (
            <span className="bg-primary-500/30 text-primary-300 text-xs px-2 py-0.5 rounded-full">
              Active
            </span>
          )}
        </div>
        {hasFilters && (
          <button
            onClick={onClear}
            className="text-xs text-white/40 hover:text-white/70 transition-colors flex items-center gap-1"
          >
            <X size={12} /> Clear all
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
          Category
        </label>
        <div className="relative">
          <select
            value={filters.category || ''}
            onChange={(e) => update('category', e.target.value || undefined)}
            className="input-base pr-8 appearance-none text-sm"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat} className="bg-gray-900 capitalize">
                {cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none" />
        </div>
      </div>

      {/* Date Range */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-white/50 uppercase tracking-wider flex items-center gap-1.5">
          <Calendar size={12} /> Date Range
        </label>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs text-white/30 mb-1 block">From</label>
            <input
              type="date"
              value={filters.dateFrom || ''}
              onChange={(e) => update('dateFrom', e.target.value || undefined)}
              className="input-base text-xs py-2 [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="text-xs text-white/30 mb-1 block">To</label>
            <input
              type="date"
              value={filters.dateTo || ''}
              onChange={(e) => update('dateTo', e.target.value || undefined)}
              className="input-base text-xs py-2 [color-scheme:dark]"
            />
          </div>
        </div>
      </div>

      {/* Tags */}
      <div className="space-y-2">
        <label className="text-xs font-medium text-white/50 uppercase tracking-wider flex items-center gap-1.5">
          <Tag size={12} /> Tags
        </label>

        {/* Tag chips */}
        {filters.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {filters.tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 text-xs bg-primary-500/20 text-primary-200 px-2 py-0.5 rounded-full"
              >
                {tag}
                <button onClick={() => removeTag(tag)} className="hover:text-white transition-colors">
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Tag input */}
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
            placeholder="Add tag…"
            className="input-base text-sm py-2 flex-1"
          />
          <button
            onClick={addTag}
            disabled={!tagInput.trim()}
            className="btn-primary text-xs px-3 py-2"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
