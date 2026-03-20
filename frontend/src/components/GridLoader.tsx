import { cn } from "@/lib/utils";

interface GridLoaderProps {
  className?: string;
}

export function GridLoader({ className }: GridLoaderProps) {
  return (
    <div className={cn("grid-loader h-10 w-10 text-foreground", className)}>
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
      <div className="cell" />
    </div>
  );
}
