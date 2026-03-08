import { useState, useCallback, useRef } from 'react';
import { Upload, X, FileText, CheckCircle, AlertCircle, FolderOpen } from 'lucide-react';
import { uploadDocument, uploadBatch } from '../services/api';

/**
 * UploadDocuments - Drag-and-drop and click-to-upload component.
 * Supports single and batch file uploads.
 *
 * Props:
 *   onUploadComplete() - called after successful upload
 */
export default function UploadDocuments({ onUploadComplete }) {
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState('general');
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [results, setResults] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const ALLOWED_TYPES = ['.pdf', '.json', '.csv', '.txt'];

  const addFiles = (incoming) => {
    const valid = Array.from(incoming).filter((f) => {
      const ext = '.' + f.name.split('.').pop().toLowerCase();
      return ALLOWED_TYPES.includes(ext);
    });
    setFiles((prev) => [...prev, ...valid].slice(0, 10));
  };

  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, []);

  const handleUpload = async () => {
    if (!files.length) return;
    setUploading(true);
    setResults(null);

    try {
      if (files.length === 1) {
        const result = await uploadDocument(files[0], category, tags, (pct) =>
          setProgress({ [0]: pct })
        );
        setResults({ success: [{ filename: files[0].name, _id: result.document?._id }], failed: [] });
      } else {
        const result = await uploadBatch(files, category, tags);
        setResults(result.results);
      }
      setFiles([]);
      onUploadComplete?.();
    } catch (err) {
      setResults({ error: err.message });
    } finally {
      setUploading(false);
      setProgress({});
    }
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Drop zone */}
      <div
        onDrop={onDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onClick={() => inputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200
          ${dragging
            ? 'border-primary-500 bg-primary-500/10'
            : 'border-white/15 hover:border-white/30 hover:bg-white/5'
          }
        `}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.json,.csv,.txt"
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
        <Upload size={36} className={`mx-auto mb-3 ${dragging ? 'text-primary-400' : 'text-white/30'}`} />
        <p className="text-white/70 font-medium">
          {dragging ? 'Drop files here' : 'Drag & drop files, or click to browse'}
        </p>
        <p className="text-white/30 text-sm mt-1">
          Supports PDF, JSON, CSV, TXT &middot; Max 50MB per file &middot; Up to 10 files
        </p>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f, i) => (
            <div key={i} className="glass-card px-4 py-3 flex items-center gap-3">
              <FileText size={18} className="text-primary-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{f.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-white/30">{formatSize(f.size)}</span>
                  {progress[i] !== undefined && (
                    <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500 transition-all duration-200"
                        style={{ width: `${progress[i]}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>
              {!uploading && (
                <button onClick={() => removeFile(i)} className="text-white/30 hover:text-white/70 transition-colors">
                  <X size={16} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Metadata inputs */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-white/40 mb-1 block">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-base text-sm"
          >
            {['general','research','legal','finance','technology','medical','education'].map(c => (
              <option key={c} value={c} className="bg-gray-900 capitalize">{c.charAt(0).toUpperCase()+c.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-white/40 mb-1 block">Tags (comma-separated)</label>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. ml, neural, bert"
            className="input-base text-sm"
          />
        </div>
      </div>

      {/* Upload button */}
      <button
        onClick={handleUpload}
        disabled={!files.length || uploading}
        className="btn-primary w-full py-3 flex items-center justify-center gap-2"
      >
        <FolderOpen size={16} />
        {uploading
          ? `Uploading ${files.length} file${files.length > 1 ? 's' : ''}…`
          : `Upload ${files.length || ''} File${files.length !== 1 ? 's' : ''}`}
      </button>

      {/* Results */}
      {results && (
        <div className="space-y-2 animate-fade-in">
          {results.error && (
            <div className="flex items-center gap-2 text-red-400 bg-red-500/10 px-4 py-3 rounded-xl text-sm">
              <AlertCircle size={16} /> {results.error}
            </div>
          )}
          {results.success?.map((r, i) => (
            <div key={i} className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 px-4 py-2.5 rounded-xl text-sm">
              <CheckCircle size={16} /> {r.filename} uploaded successfully
            </div>
          ))}
          {results.failed?.map((r, i) => (
            <div key={i} className="flex items-center gap-2 text-red-400 bg-red-500/10 px-4 py-2.5 rounded-xl text-sm">
              <AlertCircle size={16} /> {r.filename}: {r.error}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
