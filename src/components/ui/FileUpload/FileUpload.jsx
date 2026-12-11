import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { kBytes } from '../../../utils/format.js';
import { Spinner } from '../Spinner/Spinner.jsx';

export function FileUpload({ onFile, accept = { 'image/*': ['.png', '.jpg', '.jpeg', '.svg'] }, maxSize = 5 * 1024 * 1024, label = 'Upload file', loading = false }) {
  const onDrop = useCallback((files) => {
    const f = files?.[0];
    if (f) onFile?.(f);
  }, [onFile]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept, maxSize, disabled: loading });

  return (
    <div {...getRootProps()} className={`cursor-pointer rounded-lg border-2 border-dashed px-4 py-6 text-center text-sm ${
    isDragActive ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-white'
    } ${loading ? 'cursor-wait opacity-70' : ''}`} aria-busy={loading || undefined}>
      <input {...getInputProps()} />
      <p className="flex items-center justify-center gap-2 font-medium text-slate-700">{loading && <Spinner size={14} />}{label}</p>
      <p className="text-xs text-slate-500 mt-1">Drag & drop or click · max {kBytes(maxSize)}</p>
    </div>
  );
}
