import { useState, useRef, type FormEvent } from "react";
import { X, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface ArtifactModalProps {
  onSubmit: (title: string, description: string, imageUrl: string) => void;
  onClose: () => void;
}

/**
 * ArtifactModal — Minimalist form for adding a new artifact.
 *
 * For the MVP, the image is loaded via a local file input and
 * rendered as a preview using a local object URL. In production
 * this will upload to S3 via presigned URL.
 */
export function ArtifactModal({ onSubmit, onClose }: ArtifactModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Revoke previous preview to prevent memory leaks
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    // Use preview URL for local demo; will be replaced with S3 URL
    const imageUrl =
      previewUrl ?? `https://placehold.co/480x480/000/fff?text=${encodeURIComponent(title)}`;
    onSubmit(title.trim(), description.trim(), imageUrl);
  };

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40"
      onClick={onClose}
    >
      {/* Modal */}
      <div
        className="relative w-full max-w-md rounded-[--radius-card] border border-border bg-background p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-[--radius-pill] p-1 transition-colors hover:bg-muted"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <h2 className="mb-6 text-lg font-medium tracking-tight">
          Add Artifact
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Image upload */}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className={cn(
              "flex h-40 w-full items-center justify-center overflow-hidden",
              "rounded-[--radius-card] border-2 border-dashed border-border",
              "transition-colors duration-[--duration-fast] hover:border-foreground/30",
              previewUrl ? "p-0" : "p-4",
            )}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-muted-foreground">
                <Upload size={24} />
                <span className="text-sm">Click to upload image</span>
              </div>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Title */}
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={cn(
              "w-full rounded-[--radius-card] border border-border bg-background",
              "px-3 py-2 text-sm placeholder:text-muted-foreground",
              "outline-none transition-colors focus:border-foreground",
            )}
            autoFocus
          />

          {/* Description */}
          <textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className={cn(
              "w-full resize-none rounded-[--radius-card] border border-border bg-background",
              "px-3 py-2 text-sm placeholder:text-muted-foreground",
              "outline-none transition-colors focus:border-foreground",
            )}
          />

          {/* Submit */}
          <button
            type="submit"
            disabled={!title.trim()}
            className={cn(
              "w-full rounded-[--radius-pill] bg-foreground px-5 py-2.5",
              "text-sm font-medium text-accent-foreground",
              "transition-opacity hover:opacity-80",
              "disabled:cursor-not-allowed disabled:opacity-40",
            )}
          >
            Add to Grid
          </button>
        </form>
      </div>
    </div>
  );
}
