import { useState, useRef, useCallback } from 'react';
import { Upload, FileImage, X, AlertCircle } from 'lucide-react';
import { validateFile, formatFileSize } from '../utils/fileValidation';

export default function UploadZone({ onFileSelect, isLoading, disabled }) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);

  const handleFile = useCallback((file) => {
    setError(null);
    const validation = validateFile(file);
    
    if (!validation.valid) {
      setError(validation.error);
      setSelectedFile(null);
      setPreview(null);
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(file);

    if (onFileSelect) onFileSelect(file);
  }, [onFileSelect]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    if (disabled || isLoading) return;
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [disabled, isLoading, handleFile]);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled && !isLoading) setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleClick = () => {
    if (!disabled && !isLoading) inputRef.current?.click();
  };

  const handleInputChange = (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  };

  const clearFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    setPreview(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
    if (onFileSelect) onFileSelect(null);
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload microscopic image for analysis"
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
        className={`
          relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
          min-h-[240px] flex flex-col items-center justify-center p-6
          ${disabled || isLoading ? 'opacity-50 cursor-not-allowed' : ''}
          ${error ? 'border-danger bg-danger/5' : ''}
          ${dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-primary/40 hover:border-primary hover:bg-primary/[0.02]'}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.tiff,.tif"
          onChange={handleInputChange}
          className="hidden"
          id="file-upload-input"
          aria-describedby={error ? 'upload-error' : undefined}
        />

        {isLoading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-3 border-primary/20 border-t-primary rounded-full animate-[spin_1s_linear_infinite]" />
            <p className="text-sm text-white/70 font-medium">Analysing image...</p>
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full animate-[shimmer_1.5s_infinite] w-2/3" />
            </div>
          </div>
        ) : selectedFile && preview ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <div className="relative group">
              <img
                src={preview}
                alt={`Preview of ${selectedFile.name}`}
                className="max-h-[160px] rounded-lg object-contain shadow-sm"
              />
              <button
                onClick={clearFile}
                className="absolute -top-2 -right-2 bg-danger text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                aria-label="Remove selected file"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-center">
              <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                <FileImage className="w-4 h-4 text-primary" />
                {selectedFile.name}
              </div>
              <p className="text-xs text-white/50 mt-0.5">{formatFileSize(selectedFile.size)}</p>
            </div>
            <button
              onClick={clearFile}
              className="text-xs text-accent hover:text-accent-light underline underline-offset-2"
            >
              Change file
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className={`p-4 rounded-2xl transition-transform duration-200 ${
              dragOver ? 'bg-primary/10 scale-110' : 'bg-primary/5'
            }`}>
              <Upload className="w-8 h-8 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-white">
                Drag & drop your microscopic image here
              </p>
              <p className="text-xs text-white/50 mt-1">
                or <span className="text-accent font-medium underline">click to browse</span>
              </p>
            </div>
            <p className="text-xs text-white/50">
              JPEG, PNG, TIFF · Max 10 MB
            </p>
          </div>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div
          id="upload-error"
          role="alert"
          className="flex items-start gap-2 text-sm text-danger bg-danger/5 border border-danger/20 rounded-lg px-3 py-2.5"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
