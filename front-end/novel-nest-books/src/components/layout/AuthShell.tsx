import React from "react";
import Link from "next/link";
import { BookOpen } from "lucide-react";

const PAINTINGS = {
  girl: { color: "#6b2529", position: "50% 40%", short: "82%" },
  scholar: { color: "#1f5a4c", position: "50% 35%", short: "48%" },
  astronomer: { color: "#2c4a7c", position: "50% 40%", short: "45%" },
  candle: { color: "#4a2030", position: "50% 40%", short: "42%" },
};

/** Sign in, sign up and the pages around them: a painting on one side, a page to fill in on the other. */
export default function AuthShell({
  painting,
  title,
  note,
  children,
}: {
  painting: keyof typeof PAINTINGS;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  const { color, position, short } = PAINTINGS[painting];

  return (
    <div className="nest-auth">
      <div className="nest-auth-art nest-leather" style={{ "--c": color, "--short": short } as React.CSSProperties} aria-hidden>
        <figure>
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/${painting}.webp`} alt="" style={{ objectPosition: position }} />
          </span>
        </figure>
      </div>
      <div className="nest-auth-page">
        <div className="nest-page">
          <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl mb-8 md:mb-12">
            <BookOpen className="w-6 h-6" aria-hidden /> NovelNest
          </Link>
          <h1 className="text-4xl md:text-5xl leading-[1.05] tracking-tight">{title}</h1>
          <div>
            {note && <p className="mt-4 text-lg text-muted-foreground">{note}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
