"use client";

import React, { useEffect, useRef, useState } from "react";
import { CHAPTERS, type Chapter } from "./data";

const LAST = CHAPTERS.length - 1;

function Words({ c, n }: { c: Chapter; n: number }) {
  return (
    <div className="nn-words">
      <span className="nn-place">{c.place}</span>
      <b className="nn-year">{c.year}</b>
      <h3>{c.title}</h3>
      <p>{c.text}</p>
      <span className="nn-folio">{n * 2 + 2}</span>
    </div>
  );
}

function Plate({ c, n }: { c: Chapter; n: number }) {
  return (
    <div className="nn-plate">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={c.image} alt="" loading="lazy" style={{ objectPosition: c.focus }} />
      <span className="nn-credit">{c.credit}</span>
      <span className="nn-folio">{n * 2 + 3}</span>
    </div>
  );
}

/**
 * A book pinned to the screen whose pages turn as you scroll.
 * Spread n shows words n on the left and plate n on the right, so leaf n
 * carries plate n on its front and words n+1 on its back.
 */
export default function HistoryBook() {
  const track = useRef<HTMLDivElement>(null);
  const leaves = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const draw = () => {
      raf = 0;
      const room = el.offsetHeight - window.innerHeight;
      if (room <= 0) return;
      const t = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / room)) * LAST;
      leaves.current.forEach((leaf, n) => {
        if (!leaf) return;
        // Rest on each spread, then turn during the middle of the step.
        const raw = Math.min(1, Math.max(0, (t - n - 0.2) / 0.6));
        const eased = still.matches ? Math.round(raw) : raw * raw * (3 - 2 * raw);
        const lift = Math.sin(eased * Math.PI);
        leaf.style.transform = `rotateY(${-180 * eased}deg) rotateZ(${lift * -1.2}deg)`;
        leaf.style.zIndex = String(eased > 0.5 ? n + 1 : LAST * 2 - n);
        leaf.style.setProperty("--lift", lift.toFixed(3));
      });
      setActive(Math.round(t));
    };
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: top + ((el.offsetHeight - window.innerHeight) * n) / LAST, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section id="history" className="nn-history">
      <div className="nn-track" ref={track}>
        <div className="nn-pin">
          <h2 className="nn-h2 nn-history-title">Eight centuries of <em>one more page</em></h2>

          <div className="nn-book" aria-hidden>
            <div className="nn-board" />
            <div className="nn-page nn-left"><Words c={CHAPTERS[0]} n={0} /></div>
            <div className="nn-page nn-right"><Plate c={CHAPTERS[LAST]} n={LAST} /></div>
            {CHAPTERS.slice(0, LAST).map((c, n) => (
              <div
                key={c.year}
                ref={(node) => { leaves.current[n] = node; }}
                className="nn-leaf"
                style={{ zIndex: LAST * 2 - n }}
              >
                <div className="nn-page nn-front"><Plate c={c} n={n} /></div>
                <div className="nn-page nn-back"><Words c={CHAPTERS[n + 1]} n={n + 1} /></div>
              </div>
            ))}
            <div className="nn-gutter" />
          </div>

          <nav className="nn-years" aria-label="Chapters">
            {CHAPTERS.map((c, n) => (
              <button key={c.year} type="button" aria-current={n === active ? "step" : undefined} onClick={() => go(n)}>
                <b>{c.place}</b>
                <span>{c.year}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* The same chapters as plain cards: what phones show, and what screen readers read. */}
      <ol className="nn-chapters">
        {CHAPTERS.map((c, n) => (
          <li key={c.year} className="nn-reveal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.image} alt={c.credit} loading="lazy" style={{ objectPosition: c.focus }} />
            <Words c={c} n={n} />
          </li>
        ))}
      </ol>
    </section>
  );
}
