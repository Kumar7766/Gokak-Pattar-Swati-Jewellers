import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Trash2, Upload } from 'lucide-react';

interface ImageUploadProps {
  label: string;
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  captureMode?: 'user' | 'environment';
  aspectClass?: string;
  helperText?: string;
}

export function ImageUpload({
  label,
  value,
  onChange,
  captureMode = 'environment',
  aspectClass = 'aspect-[4/3]',
  helperText,
}: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [imgError, setImgError] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImgError(false);
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>

      {value && !imgError ? (
        <div className="relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
          <div className={`${aspectClass} w-full bg-slate-100 overflow-hidden`}>
            <img
              src={value}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border-t border-slate-200">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="text-xs font-medium text-[#0F1D3A] hover:underline whitespace-nowrap shrink-0"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center">
          <div className="w-9 h-9 mx-auto rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-500">
            <ImageIcon className="w-4 h-4" />
          </div>
          {helperText && <p className="mt-2 text-xs text-slate-500">{helperText}</p>}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-[#0F1D3A] hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-[#0F1D3A] hover:text-[#0F1D3A] transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              Camera
            </button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture={captureMode}
        onChange={handleFile}
        className="hidden"
      />
    </div>
  );
}
