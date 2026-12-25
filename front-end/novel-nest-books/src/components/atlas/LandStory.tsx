"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LandStory as Story } from "@/lib/types/atlas";

const readingTime = (text: string) => 3500 + text.split(" ").length * 300;

/** Plays a land's history chapter by chapter, on its own or at the reader's pace. */
export default function LandStory({ label, story, onChapter, onEnd, onClose, onNext }: {
  label: string;
  story: Story;
  onChapter: () => void;
  onEnd: () => void;
  onClose: () => void;
  onNext: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [aloud, setAloud] = useState(false);
  const { chapters } = story;
  const chapter = chapters[index];
  const isLast = index === chapters.length - 1;
  const listeners = useRef({ onChapter, onEnd });
  useEffect(() => { listeners.current = { onChapter, onEnd }; });

  useEffect(() => {
    listeners.current.onChapter();
    if (isLast) listeners.current.onEnd();
  }, [index, isLast]);

  const go = useCallback((to: number) => setIndex(Math.max(0, Math.min(chapters.length - 1, to))), [chapters.length]);

  // Moves on when the voice finishes, or after enough time to read.
  useEffect(() => {
    const next = () => (isLast ? setPlaying(false) : go(index + 1));
    if (aloud && playing) {
      const speech = new SpeechSynthesisUtterance(`${chapter.title}. ${chapter.text}`);
      speech.lang = "en";
      speech.rate = 0.95;
      let current = true;
      speech.onend = () => { if (current) next(); };
      speechSynthesis.cancel();
      speechSynthesis.speak(speech);
      return () => {
        current = false;
        speechSynthesis.cancel();
      };
    }
    if (!playing) return;
    const timer = setTimeout(next, readingTime(chapter.text));
    return () => clearTimeout(timer);
  }, [aloud, chapter, go, index, isLast, playing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [go, index, onClose]);

  const canSpeak = typeof speechSynthesis !== "undefined";

  return (
    <section className="nest-story" aria-label={`The history of ${label}`}>
      <header>
        <h1>{label}</h1>
        {canSpeak && (
          <Button variant="ghost" size="icon" aria-label={aloud ? "Stop reading aloud" : "Read aloud"} aria-pressed={aloud} onClick={() => { setAloud(!aloud); setPlaying(true); }}>
            {aloud ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
          </Button>
        )}
        <Button variant="ghost" size="icon" aria-label="Back to the globe" onClick={onClose}><X aria-hidden /></Button>
      </header>

      <div className="nest-story-page" key={index} aria-live="polite">
        {chapter.image && (
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <span><img src={chapter.image.src} alt="" onError={(e) => { e.currentTarget.closest("figure")!.hidden = true; }} /></span>
            {chapter.image.caption && (
              <figcaption><a href={chapter.image.page} target="_blank" rel="noreferrer">{chapter.image.caption}</a></figcaption>
            )}
          </figure>
        )}
        {chapter.when && <p className="nest-story-when">{chapter.when}</p>}
        {chapter.title && <h2>{chapter.title}</h2>}
        <p className="sr-only">{chapter.text}</p>
        <p className="nest-story-text" aria-hidden>
          {chapter.text.split(" ").map((word, i) => <span key={i} style={{ animationDelay: `${0.5 + i * 0.045}s` }}>{word} </span>)}
        </p>
        {isLast && <Button className="mt-5 bg-gold text-foreground hover:bg-[#f3d59a]" onClick={onNext}>Fly somewhere new <ArrowRight aria-hidden /></Button>}
      </div>

      <footer>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Previous chapter" disabled={index === 0} onClick={() => go(index - 1)}><ArrowLeft aria-hidden /></Button>
          <Button variant="ghost" size="icon" aria-label={playing ? "Pause" : "Play"} onClick={() => { if (!playing && isLast) go(0); setPlaying(!playing); }}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Next chapter" disabled={isLast} onClick={() => go(index + 1)}><ArrowRight aria-hidden /></Button>
          <ol>
            {chapters.map((c, i) => (
              <li key={i}>
                <button aria-label={`Chapter ${i + 1}${c.title ? `: ${c.title}` : ""}`} aria-current={i === index ? "step" : undefined} data-done={i < index || undefined} onClick={() => go(i)} />
              </li>
            ))}
          </ol>
        </div>
        <a href={story.source} target="_blank" rel="noreferrer">From Wikipedia, CC BY-SA</a>
      </footer>
    </section>
  );
}
