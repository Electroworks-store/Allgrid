import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { GridLoader } from "@/components/GridLoader";
import { ArtifactDetailModal } from "@/components/ArtifactDetailModal";
import { userApi, type PublicProfile, type PublicProfileArtifact } from "@/services/api";

interface PublicCollectionPageProps {
  username: string;
  collectionSlug: string;
}

export function PublicCollectionPage({ username, collectionSlug }: PublicCollectionPageProps) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const [cellSize, setCellSize] = useState(100);
  const [gap, setGap] = useState(12);
  const [cols, setCols] = useState(12);
  const [selectedArtifact, setSelectedArtifact] = useState<PublicProfileArtifact | null>(null);

  useEffect(() => {
    setLoaded(false);
    setProfile(null);
    setError(null);
    userApi.publicProfile(username)
      .then(setProfile)
      .catch(() => setError("User not found"))
      .finally(() => setLoaded(true));
  }, [username]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const compute = () => {
      const style = getComputedStyle(document.documentElement);
      const c = parseInt(style.getPropertyValue("--grid-columns")) || 12;
      const g = parseInt(style.getPropertyValue("--grid-gap")) || 12;
      setCols(c);
      setGap(g);
      const w = el.clientWidth;
      setCellSize((w - (c - 1) * g) / c);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [loaded]);

  if (!loaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <GridLoader />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">User not found</p>
        <button onClick={() => navigate(-1)} className="text-sm text-foreground underline underline-offset-4">
          Go back
        </button>
      </div>
    );
  }

  const collection = profile.collections.find(
    (c) => c.name.toLowerCase() === collectionSlug.toLowerCase(),
  );

  if (!collection) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Collection not found</p>
        <button onClick={() => navigate(`/${username}`)} className="text-sm text-foreground underline underline-offset-4">
          Back to profile
        </button>
      </div>
    );
  }

  const arts = collection.artifacts;
  const maxRow = arts.length > 0
    ? arts.reduce((max, a) => Math.max(max, a.gridY + a.spanH - 1), 0)
    : 0;
  const gridRows = Math.max(6, maxRow + 2);

  return (
    <div className="w-full px-4 py-6 sm:px-6 sm:py-8">
      {/* Header */}
      <div className="mb-6 flex items-center gap-4 sm:mb-8">
        <button
          onClick={() => navigate(`/${username}`)}
          className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} />
          <span className="hidden sm:inline">@{username}</span>
        </button>
        <h1 className="text-xl font-medium tracking-tight sm:text-2xl">
          {collection.name}
        </h1>
      </div>

      {/* Read-only grid */}
      {arts.length === 0 ? (
        <div className="flex min-h-[40vh] items-center justify-center">
          <p className="text-muted-foreground">No artifacts in this collection.</p>
        </div>
      ) : (
        <div
          ref={gridRef}
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${gridRows}, ${cellSize}px)`,
            gap: `${gap}px`,
          }}
        >
          {/* Background grid cells */}
          {Array.from({ length: gridRows * cols }, (_, i) => {
            const c = (i % cols) + 1;
            const r = Math.floor(i / cols) + 1;
            return (
              <div
                key={`cell-${c}-${r}`}
                style={{ gridColumn: c, gridRow: r }}
                className="rounded-[--radius-card] border border-dashed border-border/30 bg-muted/10"
              />
            );
          })}

          {/* Artifacts */}
          {arts.map((art) => (
            <ArtifactReadOnly key={art.id} artifact={art} onClick={() => setSelectedArtifact(art)} />
          ))}
        </div>
      )}

      {/* Artifact detail modal (viewer mode) */}
      {selectedArtifact && (
        <ArtifactDetailModal
          artifact={selectedArtifact}
          isOwner={false}
          onClose={() => setSelectedArtifact(null)}
        />
      )}
    </div>
  );
}

function ArtifactReadOnly({ artifact, onClick }: { artifact: PublicProfileArtifact; onClick?: () => void }) {
  return (
    <div
      className={cn(
        "group relative z-10 cursor-pointer overflow-hidden rounded-[--radius-card] border border-border bg-muted shadow-[--shadow-card]",
      )}
      style={{
        gridColumn: `${artifact.gridX} / span ${artifact.spanW}`,
        gridRow: `${artifact.gridY} / span ${artifact.spanH}`,
      }}
      onClick={onClick}
    >
      <img
        src={artifact.imageUrl}
        alt={artifact.title}
        className="absolute inset-0 h-full w-full object-cover"
        style={{
          transformOrigin: `${artifact.imgOffsetX}% ${artifact.imgOffsetY}%`,
          transform: "scale(1.5)",
        }}
        loading="lazy"
        referrerPolicy="no-referrer"
      />
      {/* Hover metadata overlay */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-end px-4 pb-3 pt-10",
          "bg-gradient-to-t from-black/80 to-transparent",
          "translate-y-2 opacity-0 transition-all duration-[--duration-normal] group-hover:translate-y-0 group-hover:opacity-100",
        )}
      >
        <span className="truncate text-sm font-medium text-white">{artifact.title}</span>
        {artifact.description && (
          <span className="truncate text-xs text-white/70">{artifact.description}</span>
        )}
      </div>
    </div>
  );
}
