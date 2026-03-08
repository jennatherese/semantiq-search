import { useState, useEffect } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, Tooltip, ResponsiveContainer, XAxis, YAxis
} from 'recharts';
import { getAnalytics } from '../services/api';
import { TrendingUp, Database, Search, ThumbsUp, Clock, RefreshCw } from 'lucide-react';

const PALETTE = ['#818cf8', '#c084fc', '#fb7185', '#34d399', '#60a5fa', '#f9a825'];

/**
 * Analytics - Dashboard showing search statistics and trends.
 */
export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [days, setDays] = useState(30);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAnalytics(days);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [days]);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass-card p-5 h-24" />
          ))}
        </div>
        <div className="glass-card p-5 h-48" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card p-8 text-center text-red-400">
        <p className="font-medium">Failed to load analytics</p>
        <p className="text-sm text-white/40 mt-1">{error}</p>
        <button onClick={load} className="btn-primary mt-4 text-sm">Retry</button>
      </div>
    );
  }

  const { summary, topQueries, searchesByDay, documentsByCategory, feedback, recentSearches } = data;
  const totalFeedback = (feedback?.relevant || 0) + (feedback?.notRelevant || 0);
  const relevancePct = totalFeedback > 0 ? Math.round((feedback.relevant / totalFeedback) * 100) : 0;

  const statCards = [
    { icon: Search, label: 'Searches', value: summary.totalSearches, color: 'text-primary-400' },
    { icon: Database, label: 'Documents', value: summary.totalDocuments, color: 'text-purple-400' },
    { icon: TrendingUp, label: 'Avg Match', value: `${summary.avgSimilarity}%`, color: 'text-emerald-400' },
    { icon: ThumbsUp, label: 'Relevance', value: totalFeedback ? `${relevancePct}%` : 'N/A', color: 'text-yellow-400' }
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="glass-card px-3 py-2 text-xs border border-white/10">
        <p className="text-white/60 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white/80">Search Analytics</h2>
        <div className="flex items-center gap-2">
          {[7, 30, 90].map(d => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`text-xs px-3 py-1.5 rounded-lg transition-colors ${
                days === d
                  ? 'bg-primary-600/40 text-primary-300 font-semibold'
                  : 'text-white/40 hover:text-white/70'
              }`}
            >
              {d}d
            </button>
          ))}
          <button onClick={load} className="p-1.5 text-white/30 hover:text-white/70 transition-colors ml-1">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="glass-card p-4 space-y-1">
            <div className="flex items-center gap-2 text-white/40 text-xs">
              <Icon size={13} /> {label}
            </div>
            <p className={`text-2xl font-bold font-mono ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Searches over time */}
      {searchesByDay?.length > 1 && (
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white/60">Searches Over Time</h3>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={searchesByDay} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <XAxis dataKey="date" tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="count" stroke="#818cf8" strokeWidth={2} dot={false} name="Searches" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Documents by category */}
        {documentsByCategory?.length > 0 && (
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white/60">Documents by Category</h3>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie
                  data={documentsByCategory}
                  dataKey="count"
                  nameKey="category"
                  cx="50%" cy="50%"
                  innerRadius={40} outerRadius={65}
                  paddingAngle={3}
                >
                  {documentsByCategory.map((_, i) => (
                    <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2">
              {documentsByCategory.map((c, i) => (
                <span key={c.category} className="flex items-center gap-1 text-xs text-white/50">
                  <span className="w-2 h-2 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
                  {c.category} ({c.count})
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Top queries */}
        {topQueries?.length > 0 && (
          <div className="glass-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white/60">Top Queries</h3>
            <div className="space-y-2">
              {topQueries.slice(0, 6).map((q, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-white/70 truncate">{q.query}</p>
                    <div className="mt-1 h-1 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(q.count / topQueries[0].count) * 100}%`,
                          background: PALETTE[i % PALETTE.length]
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-xs text-white/30 flex-shrink-0">{q.count}x</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Recent searches */}
      {recentSearches?.length > 0 && (
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white/60">Recent Searches</h3>
          <div className="space-y-2">
            {recentSearches.map((s, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Search size={11} className="text-white/30 flex-shrink-0" />
                  <span className="text-sm text-white/70 truncate">{s.query}</span>
                  <span className="text-xs text-white/30 flex-shrink-0">
                    {s.resultsCount} result{s.resultsCount !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                  <span className="text-xs text-white/30 flex items-center gap-1">
                    <Clock size={10} /> {s.latencyMs}ms
                  </span>
                  <span className="text-xs text-white/20">
                    {new Date(s.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
