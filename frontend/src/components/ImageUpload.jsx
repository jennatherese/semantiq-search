import { useState, useCallback, useRef } from 'react';
import { Image, X, Search, AlertCircle } from 'lucide-react';
import axios from 'axios';

/**
 * ImageUpload - Upload an image and search for similar documents using CLIP embeddings.
 *
 * Props:
 *   onResults(results, meta) - called with search results
 *   onLoading(bool) - signals loading state to parent
 */
export default function ImageUpload({ onResults, onLoading }) {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

  const loadImage = (file) => {
    if (!ALLOWED.includes(file.type)) {
      setError('Please upload a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB.');
      return;
    }
    setError(null);
    setImage(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) loadImage(file);
  }, []);

  const clearImage = () => {
    setImage(null);
    setPreview(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleSearch = async () => {
    if (!image) return;
    setSearching(true);
    setError(null);
    onLoading?.(true);

    try {
      const formData = new FormData();
      formData.append('image', image);

      const BASE_URL = import.meta.env.VITE_API_URL || '/api';
      const response = await axios.post(`${BASE_URL}/search/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 30000
      });

      onResults?.(response.data.results || [], response.data.meta);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Image search failed';
      setError(msg);
      onResults?.([], {});
    } finally {
      setSearching(false);
      onLoading?.(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Drop zone or preview */}
      {!preview ? (
        <div
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onClick={() => inputRef.current?.click()}
          className={`
            border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200
            ${dragging
              ? 'border-primary-500 bg-primary-500/10'
              : 'border-white/15 hover:border-white/30 hover:bg-white/5'
            }
          `}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files[0] && loadImage(e.target.files[0])}
          />
          <Image size={32} className={`mx-auto mb-3 ${dragging ? 'text-primary-400' : 'text-white/30'}`} />
          <p className="text-white/60 font-medium text-sm">
            {dragging ? 'Drop image here' : 'Upload an image to search similar documents'}
          </p>
          <p className="text-white/30 text-xs mt-1">JPG, PNG, WebP &middot; Max 10MB</p>
        </div>
      ) : (
        <div className="relative group rounded-2xl overflow-hidden border border-white/10">
          <img src={preview} alt="Search image" className="w-full max-h-64 object-contain bg-white/5" />
          <button
            onClick={clearImage}
            className="absolute top-3 right-3 bg-black/60 text-white p-1.5 rounded-full
                       opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/80"
          >
            <X size={16} />
          </button>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/50 to-transparent p-3">
            <p className="text-xs text-white/70">{image?.name}</p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-500/10 px-4 py-3 rounded-xl text-sm animate-fade-in">
          <AlertCircle size={15} /> {error}
        </div>
      )}

      {/* Search button */}
      {preview && (
        <button
          onClick={handleSearch}
          disabled={searching}
          className="btn-primary w-full flex items-center justify-center gap-2 py-3"
        >
          <Search size={16} />
          {searching ? 'Searching by image…' : 'Search Similar Documents'}
        </button>
      )}
    </div>
  );
}
