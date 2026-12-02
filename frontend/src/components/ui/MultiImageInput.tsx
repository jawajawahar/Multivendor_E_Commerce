"use client";

import { useRef, useState } from "react";
import { Plus, Trash2, Link2, Upload, Star, Loader2 } from "lucide-react";

interface MultiImageInputProps {
  imageUrls: string[];
  onChange: (urls: string[]) => void;
  label?: string;
}

export function MultiImageInput({ imageUrls, onChange, label = "Product Images" }: MultiImageInputProps) {
  const [newUrl, setNewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const addUrl = (raw?: string) => {
    const trimmed = (raw ?? newUrl).trim();
    if (!trimmed) return;
    if (!imageUrls.includes(trimmed)) {
      onChange([...imageUrls, trimmed]);
    }
    setNewUrl("");
    setUploadError(null);
  };

  const handleUrlBlur = () => {
    const trimmed = newUrl.trim();
    // Auto-commit pasted web URLs so users who forget to click "Add URL" don't lose their image
    if (/^(https?:\/\/|\/api\/uploads\/)/i.test(trimmed)) {
      addUrl(trimmed);
    }
  };

  const removeUrl = (indexToRemove: number) => {
    onChange(imageUrls.filter((_, idx) => idx !== indexToRemove));
  };

  const setPrimary = (indexToPrimary: number) => {
    if (indexToPrimary === 0) return;
    const target = imageUrls[indexToPrimary];
    const rest = imageUrls.filter((_, idx) => idx !== indexToPrimary);
    onChange([target, ...rest]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addUrl();
    }
  };

  const optimizeImageFile = (file: File): Promise<File> => {
    // Skip GIFs (preserve animation) and already-compact files under 1.5 MB
    if (file.type === "image/gif" || file.size <= 1.5 * 1024 * 1024) {
      return Promise.resolve(file);
    }
    return new Promise((resolve) => {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1600;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size <= 2 * 1024 * 1024) {
          resolve(file);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.round(width * scale);
        height = Math.round(height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const ext = outType === "image/png" ? "png" : "jpg";
            const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
            resolve(new File([blob], `${baseName}.${ext}`, { type: outType }));
          },
          outType,
          0.86
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  };

  const uploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (list.length === 0) {
      setUploadError("Please select valid image files (JPG, PNG, WebP, GIF).");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const optimized = await Promise.all(list.map(optimizeImageFile));
      const formData = new FormData();
      optimized.forEach((file) => formData.append("files", file));

      const res = await fetch("/api/uploads/products", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !Array.isArray(json.urls)) {
        throw new Error(json.error || "Image upload failed");
      }
      onChange([...imageUrls, ...json.urls]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="label mb-0">{label}</label>
        <span className="text-[12px] font-semibold text-ink-3">
          {imageUrls.length} {imageUrls.length === 1 ? "image" : "images"} added
        </span>
      </div>

      {/* Upload from local device (drag & drop or click) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (e.dataTransfer.files?.length) {
            uploadFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border-2 border-dashed px-4 py-3.5 cursor-pointer transition-colors ${
          dragging ? "border-brand bg-brand/5" : "border-line hover:border-brand/60 bg-tile/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              uploadFiles(e.target.files);
            }
          }}
        />
        <div className="flex items-center gap-3 text-left">
          <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-[13px] font-semibold text-ink">
              {uploading ? "Uploading image(s)..." : "Upload from your device"}
            </p>
            <p className="text-[11.5px] text-ink-3">
              Click to browse or drag &amp; drop multiple JPG, PNG, WebP photos (large images auto-fit)
            </p>
          </div>
        </div>
        <span className="btn btn-secondary text-[12px] py-1.5 px-3 shrink-0 pointer-events-none">
          Choose Files
        </span>
      </div>

      {/* Or paste an external image URL */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Link2 className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            onBlur={handleUrlBlur}
            onKeyDown={handleKeyDown}
            placeholder="Or paste image URL (https://...)"
            className="input pl-10"
          />
        </div>
        <button
          type="button"
          onClick={() => addUrl()}
          disabled={!newUrl.trim()}
          className="btn btn-secondary shrink-0 font-semibold disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add URL</span>
        </button>
      </div>

      {uploadError && (
        <p className="text-[12px] font-medium text-critical">{uploadError}</p>
      )}

      {/* Grid of added image thumbnails */}
      {imageUrls.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {imageUrls.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className={`group relative aspect-[4/3] rounded-lg overflow-hidden border bg-tile shadow-xs transition-all ${
                idx === 0 ? "border-brand ring-2 ring-brand/20" : "border-line"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Product image ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-1"
              />

              {/* Cover badge on first image */}
              {idx === 0 && (
                <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-brand text-white shadow-xs">
                  Cover
                </div>
              )}

              {/* Overlay controls: Remove & Set as Primary */}
              <div className="absolute inset-0 bg-ink/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                {idx !== 0 && (
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    title="Make this the cover/primary image"
                    className="p-1.5 rounded-full bg-white text-ink hover:text-brand transition-colors"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeUrl(idx)}
                  title="Remove image"
                  className="p-1.5 rounded-full bg-critical text-white hover:bg-critical-ink transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="hint text-[12px]">
        Upload local photos or paste web image URLs. The first image serves as the main card cover in the store.
      </p>
    </div>
  );
}
