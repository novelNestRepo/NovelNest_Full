"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const LEATHERS = ["#7f2c2f", "#1f5a4c", "#2c4a7c", "#8a5426", "#5a2a4c", "#3a3d63"];

/** The same title always gets the same leather. */
const leatherFor = (title: string) =>
  LEATHERS[[...title].reduce((sum, char) => sum + char.charCodeAt(0), 0) % LEATHERS.length];

/** A book that opens a little on hover. Falls back to a titled leather cover when there is no usable image. */
export default function BookCover({
  title = "Untitled",
  author,
  src,
  className,
}: {
  title?: string;
  author?: string;
  src?: string | null;
  className?: string;
}) {
  // The catalogue stores Gutenberg's tiny thumbnails; the same cover exists in a sharper size.
  src = src?.replace(/\.cover\.small\.jpg$/, ".cover.medium.jpg");
  const [brokenSrc, setBrokenSrc] = useState<string | null>(null);

  return (
    <span className={cn("nest-book", className)}>
      <span className="nest-cover">
        {src && src !== brokenSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`Cover of ${title}`}
            loading="lazy"
            onError={() => setBrokenSrc(src)}
          />
        ) : (
          <span
            className="nest-leather nest-plain"
            style={{ "--c": leatherFor(title) } as React.CSSProperties}
          >
            <b dir="auto">{title}</b>
            {author && <small dir="auto">{author}</small>}
          </span>
        )}
      </span>
    </span>
  );
}
