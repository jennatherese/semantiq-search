import { useState } from 'react';
import SearchBar from './components/SearchBar';
import FilterPanel from './components/FilterPanel';
import ResultsDisplay from './components/ResultsDisplay';
import UploadDocuments from './components/UploadDocuments';
import ImageUpload from './components/ImageUpload';
import Analytics from './components/Analytics';
import { search } from './services/api';
import { Search, BarChart2, Upload, Image as ImageIcon, Sparkles } from 'lucide-react';

const TABS = [
  { id: 'search', label: 'Search', icon: Search },
  { id: 'upload', label: 'Upload', icon: Upload },
  { id: 'image', label: 'Image Search', icon: ImageIcon },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('search');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [searchId, setSearchId] = useState(null);
  const [currentQuery, setCurrentQuery] = useState('');
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ tags: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState(null);
  const [uploadCount, setUploadCount] = useState(0);

  const handleSearch = async (query, semanticWeight) => {
    setLoading(true);
    setError(null);
    setCurrentQuery(query);
    try {
      const activeFilters = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v && (Array.isArray(v) ? v.length > 0 : true))
      );
      const data = await search(query, activeFilters, 10, semanticWeight);
      setResults(data.results || []);
      setSearchId(data.meta?.searchId || null);
      setMeta(data.meta || {});
    } catch (err) {
      setError(err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => setFilters({ tags: [] });

  return (
    <div className="min-h-screen bg-gradient-dark">
      {/* Animated background overlay */}
      <div className="fixed inset-0 opacity-30 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary-500 rounded-full mix-blend-multiply filter blur-3xl animate-float" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ocean-500 rounded-full mix-blend-multiply filter blur-3xl animate-float" style={{animationDelay: '2s'}} />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl border-b border-ocean-800/30 bg-navy-500/80">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 bg-gradient-teal rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/30 animate-glow">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold text-white tracking-tight">
                Semanti<span className="text-accent-500">Q</span>
              </h1>
              <p className="text-xs text-ocean-300 font-medium">AI-Powered Search</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-2">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`
                  flex items-center gap-2 px-5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300
                  ${activeTab === id
                    ? 'bg-gradient-teal text-white shadow-lg shadow-primary-500/30'
                    : 'text-ocean-200 hover:text-white hover:bg-navy-600/50'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden md:block">{label}</span>
              </button>
            ))}
          </nav>

          {/* Status Badge */}
          <div className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-full bg-navy-600/50 border border-ocean-700/50">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            <span className="text-xs text-ocean-200 font-medium">MongoDB Atlas</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        
        {/* SEARCH TAB */}
        {activeTab === 'search' && (
          <div className="space-y-8">
            {/* Hero Section */}
            <div className="text-center space-y-6 py-16">
              <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary-500/10 border border-primary-500/30 text-primary-300 text-sm font-medium mb-4">
                <Sparkles className="w-4 h-4" />
                <span>Powered by AI Vector Embeddings</span>
              </div>
              
              <h1 className="text-6xl md:text-7xl font-display font-bold text-white tracking-tight">
                Semantic Search<br/>
                <span className="bg-gradient-to-r from-primary-400 to-ocean-400 bg-clip-text text-transparent">
                  Made Simple
                </span>
              </h1>
              
              <p className="text-xl text-ocean-200 max-w-2xl mx-auto leading-relaxed">
                Search your MongoDB documents with natural language.<br/>
                AI understands meaning, not just keywords.
              </p>
            </div>

            {/* Search Interface */}
            <SearchBar
              onSearch={handleSearch}
              loading={loading}
              showFilters={showFilters}
              onToggleFilters={() => setShowFilters(p => !p)}
            />

            {/* Results Area */}
            <div className="flex gap-6 items-start">
              {showFilters && (
                <aside className="w-72 flex-shrink-0 hidden lg:block">
                  <FilterPanel 
                    filters={filters} 
                    onChange={setFilters} 
                    onClear={handleClearFilters} 
                  />
                </aside>
              )}
              
              <div className="flex-1 min-w-0">
                {error && (
                  <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
                    ⚠️ Search Error: {error}
                  </div>
                )}
                
                {showFilters && (
                  <div className="lg:hidden mb-6">
                    <FilterPanel 
                      filters={filters} 
                      onChange={setFilters} 
                      onClear={handleClearFilters} 
                    />
                  </div>
                )}
                
                <ResultsDisplay
                  results={results}
                  searchId={searchId}
                  query={currentQuery}
                  loading={loading}
                  meta={meta}
                />
                
                {!loading && results === null && !error && (
                  <div className="text-center py-24 space-y-6">
                    <div className="w-24 h-24 mx-auto bg-gradient-teal rounded-3xl flex items-center justify-center shadow-xl shadow-primary-500/20 animate-float">
                      <Search className="w-12 h-12 text-white" />
                    </div>
                    <div>
                      <p className="text-xl text-ocean-200 font-medium mb-2">
                        Ready to search
                      </p>
                      <p className="text-ocean-300 text-sm max-w-md mx-auto">
                        Try queries like "machine learning research" or "climate change reports"
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* UPLOAD TAB */}
        {activeTab === 'upload' && (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-4 py-12">
              <h2 className="text-4xl font-display font-bold text-white">
                Upload Documents
              </h2>
              <p className="text-lg text-ocean-200">
                Add PDF, JSON, CSV, or TXT files. They'll be embedded automatically.
              </p>
            </div>
            <UploadDocuments onUploadComplete={() => setUploadCount(c => c + 1)} />
          </div>
        )}

        {/* IMAGE SEARCH TAB */}
        {activeTab === 'image' && (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-4 py-12">
              <h2 className="text-4xl font-display font-bold text-white">
                Image Search
              </h2>
              <p className="text-lg text-ocean-200">
                Upload an image to find semantically similar documents using CLIP.
              </p>
            </div>
            <ImageUpload
              onResults={(imgResults, imgMeta) => {
                const enriched = imgResults.map(r => ({
                  ...r,
                  content: r.content || r.snippet || ''
                }));
                setResults(enriched);
                setMeta(imgMeta);
                setCurrentQuery('[image-search]');
                setSearchId(imgMeta?.searchId || 'image-' + Date.now());
              }}
              onLoading={setLoading}
            />
            {(loading || results !== null) && (
              <ResultsDisplay
                results={results}
                searchId={searchId}
                query="image search"
                loading={loading}
                meta={meta}
              />
            )}
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="max-w-6xl mx-auto">
            <Analytics />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-24 py-12 border-t border-ocean-800/30">
        <div className="max-w-7xl mx-auto px-6 text-center space-y-3">
          <p className="text-ocean-300 text-sm font-medium">
            SemantiQ • MongoDB Vector Search + Sentence Transformers + CLIP
          </p>
          <p className="text-ocean-400 text-xs">
            Built for MongoDB Hackathon 2026
          </p>
        </div>
      </footer>
    </div>
  );
}