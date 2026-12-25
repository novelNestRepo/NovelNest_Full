"use client";

import React, { useState } from "react";
import { SHELF } from "./data";

/** A shelf of classics. Picking a spine sets its opening line. */
export default function FirstLines() {
  const [pick, setPick] = useState(4);
  const b = SHELF[pick];

  return (
    <section id="library" className="nn-lines">
      <div className="nn-wrap">
        <h2 className="nn-h2 nn-reveal">Judge a book by its first line.</h2>

        <blockquote key={pick} className="nn-quote" aria-live="polite">
          <p lang={b.rtl ? "ar" : "en"} dir={b.rtl ? "rtl" : "ltr"} className={b.rtl ? "nn-arabic" : ""}>
            {b.line.split(" ").map((w, i) => (
              <React.Fragment key={i}>
                <span style={{ animationDelay: `${Math.min(i * 38, 900)}ms` }}>{w}</span>{" "}
              </React.Fragment>
            ))}
          </p>
          {b.translation && <p className="nn-translation">{b.translation}</p>}
          <footer>
            <cite lang={b.rtl ? "ar" : undefined}>{b.title}</cite>, {b.author}
          </footer>
        </blockquote>

        <div className="nn-shelf">
          <div className="nn-spines" role="group" aria-label="Pick a book">
            {SHELF.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-pressed={i === pick}
                aria-label={`${s.title}, ${s.author}`}
                onClick={() => setPick(i)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setPick(i); }}
                className="nn-spine"
                style={{ "--c": s.color, "--ink": s.ink, "--w": s.w, "--h": s.h, "--i": i } as React.CSSProperties}
              >
                <span className={s.rtl ? "nn-arabic" : ""}>{s.title}</span>
              </button>
            ))}
          </div>
          <div className="nn-plank" />
        </div>
      </div>
    </section>
  );
}
