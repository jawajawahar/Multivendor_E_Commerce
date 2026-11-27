"use client";

import { useState } from "react";
import { Plus, Trash2, Image as ImageIcon, Star } from "lucide-react";

interface MultiImageInputProps {
  imageUrls: string[];
  onChange: (urls: string[]) => void;
  label?: string;
}

export function MultiImageInput({ imageUrls, onChange, label = "Product Images" }: MultiImageInputProps) {
  const [newUrl, setNewUrl] = useState("");

  const addUrl = () => {
    const trimmed = newUrl.trim();
    if (!trimmed) return;
    onChange([...imageUrls, trimmed]);
    setNewUrl("");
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

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="label mb-0">{label}</label>
        <span className="text-[12px] font-semibold text-ink-3">
          {imageUrls.length} {imageUrls.length === 1 ? "image" : "images"} added
        </span>
      </div>

      {/* Input to add a new image URL */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <ImageIcon className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="url"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste image URL (https://...)"
            className="input pl-10"
          />
        </div>
        <button
          type="button"
          onClick={addUrl}
          disabled={!newUrl.trim()}
          className="btn btn-secondary shrink-0 font-semibold disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>Add Image</span>
        </button>
      </div>

      {/* Grid of added image thumbnails */}
      {imageUrls.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {imageUrls.map((url, idx) => (
            <div
              key={idx}
              className={`group relative aspect-[4/3] rounded-lg overflow-hidden border bg-tile shadow-xs transition-all ${
                idx === 0 ? "border-brand ring-2 ring-brand/20" : "border-line"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Product image ${idx + 1}`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  // Fallback for broken URLs
                  (e.target as HTMLImageElement).src =
                    "https://images.unsplash.com/photo-1560393464-5c69a73c5770?auto=format&fit=crop&w=400&q=80";
                }}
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
        You can add multiple images. The first image serves as the main card cover in the store and deals slider.
      </p>
    </div>
  );
}

