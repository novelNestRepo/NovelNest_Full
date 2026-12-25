"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Dices, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import LandStory from "@/components/atlas/LandStory";
import { Globe } from "@/components/atlas/globe";
import PageLoader from "@/components/custom/PageLoader";
import { Button } from "@/components/ui/button";
import lands from "@/data/lands.json";
import type { LandStory as Story } from "@/lib/types/atlas";

const LANDS: Record<string, { label: string; file: string }> = lands;
const NAMES = Object.keys(LANDS);
const BY_LABEL = NAMES.map((name) => ({ name, label: LANDS[name].label })).sort((a, b) => a.label.localeCompare(b.label));
const PASSPORT = "atlas:visited";

const readPassport = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(PASSPORT) ?? "[]");
    return Array.isArray(saved) ? saved.filter((name) => name in LANDS) : [];
  } catch {
    return [];
  }
};

export default function AtlasPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<Globe | null>(null);
  const trip = useRef(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [land, setLand] = useState<string | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [hint, setHint] = useState<{ label: string; x: number; y: number } | null>(null);
  const [visited, setVisited] = useState<string[]>([]);

  const leave = useCallback(() => {
    trip.current++;
    setLand(null);
    setStory(null);
    globe.current?.leave();
  }, []);

  const visit = useCallback(async (name: string) => {
    const mine = ++trip.current;
    setHint(null);
    setStory(null);
    setLand(name);
    const wide = innerWidth >= 900;
    globe.current?.setMargins(wide ? Math.min(480, innerWidth * 0.42) : 0, wide ? 0 : innerHeight * 0.58);
    try {
      const [res] = await Promise.all([fetch(`/atlas/stories/${LANDS[name].file}.json`), globe.current?.flyTo(name)]);
      if (!res.ok) throw new Error(`Story answered ${res.status}`);
      const told: Story = await res.json();
      if (mine === trip.current) setStory(told);
    } catch {
      if (mine !== trip.current) return;
      toast.error("We couldn’t open that story. Please try again.");
      leave();
    }
  }, [leave]);

  const start = useCallback(() => {
    setState("loading");
    globe.current?.load().then(() => setState("ready"), () => setState("failed"));
  }, []);

  useEffect(() => {
    const drawn = new Globe(canvas.current!, {
      onPick: visit,
      onSea: () => toast("Only waves here. Try a coast.", { id: "sea" }),
      onHover: (name, x, y) => setHint(name ? { label: LANDS[name]?.label ?? name, x, y } : null),
    });
    globe.current = drawn;
    const passport = readPassport();
    setVisited(passport);
    drawn.setVisited(passport);
    start();
    return () => drawn.destroy();
  }, [start, visit]);

  const stamp = () => {
    if (!land || visited.includes(land)) return;
    const next = [...visited, land];
    setVisited(next);
    globe.current?.setVisited(next);
    try { localStorage.setItem(PASSPORT, JSON.stringify(next)); } catch {}
    toast.success(`${LANDS[land].label} is stamped in your passport.`);
  };

  const surprise = () => {
    const fresh = NAMES.filter((name) => name !== land && !visited.includes(name));
    const from = fresh.length ? fresh : NAMES;
    visit(from[Math.floor(Math.random() * from.length)]);
  };

  return (
    <div className="nest-atlas">
      <canvas ref={canvas} aria-label="A globe. Pick a land by name in the box above if you can't use the map." role="img" />

      <div className="nest-atlas-bar">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/playground" aria-label="Back to the playground"><ArrowLeft aria-hidden /></Link>
        </Button>
        <select aria-label="Find a land" value={land ?? ""} onChange={(e) => e.target.value && visit(e.target.value)} disabled={state !== "ready"}>
          <option value="">Find a land</option>
          {BY_LABEL.map(({ name, label }) => <option key={name} value={name}>{label}</option>)}
        </select>
        <Button variant="ghost" onClick={surprise} disabled={state !== "ready"}><Dices aria-hidden /> <span className="max-sm:sr-only">Surprise me</span></Button>
        <p className="ml-auto text-right text-sm tabular-nums"><strong className="text-gold">{visited.length}</strong> of {NAMES.length} lands<span className="max-sm:hidden"> visited</span></p>
      </div>

      {!land && state === "ready" && (
        <div className="nest-atlas-title">
          <h1>Every land has a story</h1>
          <p>Spin the globe and touch any country to hear it.</p>
        </div>
      )}
      {state === "loading" && <div className="absolute inset-0 grid place-content-center pointer-events-none [&_*]:text-[#f3e3c8]"><PageLoader label="Unrolling the maps..." /></div>}
      {state === "failed" && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-4 text-lg">
          <p>We couldn&rsquo;t unroll the maps.</p>
          <Button onClick={start}>Try again</Button>
        </div>
      )}
      {hint && !land && <span className="nest-atlas-hint" style={{ left: hint.x, top: hint.y }}>{hint.label}</span>}
      {land && !story && <p role="status" className="nest-atlas-flying">Flying to {LANDS[land].label}...</p>}
      {!land && state === "ready" && (
        <div className="absolute bottom-5 right-5 grid gap-1">
          <Button variant="ghost" size="icon" aria-label="Closer" onClick={() => globe.current?.zoomBy(1.5)}><Plus aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label="Farther" onClick={() => globe.current?.zoomBy(1 / 1.5)}><Minus aria-hidden /></Button>
        </div>
      )}
      {land && story && (
        <LandStory
          key={land}
          label={LANDS[land].label}
          file={LANDS[land].file}
          story={story}
          onChapter={() => globe.current?.ripple()}
          onEnd={stamp}
          onClose={leave}
          onNext={surprise}
        />
      )}
    </div>
  );
}
