import React from "react";

// Solid glyphs for both sides, forced to text style so phones don't swap in emoji.
const PIECES: Record<number, string> = {
  1: "♚", 6: "♜", 10: "♟", 13: "♟", 14: "♟", 19: "♞", 28: "♟", 35: "♝", 42: "♞", 49: "♟", 54: "♟", 55: "♟", 62: "♚",
};

/** What you can actually do in NovelNest, one arched room each. */
export default function Rooms() {
  return (
    <section id="rooms" className="nn-rooms">
      <div className="nn-wrap">
        <h2 className="nn-h2 nn-reveal">Pull up a chair. <em>There&rsquo;s room.</em></h2>

        <div className="nn-doors">
          <article className="nn-door nn-reveal">
            <div className="nn-doorway nn-talk" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/hariri.webp" alt="" loading="lazy" style={{ objectPosition: "50% 88%" }} />
              <p className="nn-say" style={{ "--n": 0 } as React.CSSProperties}>Chapter four. I have opinions.</p>
              <p className="nn-say nn-say-b" style={{ "--n": 1 } as React.CSSProperties}>No spoilers, I&rsquo;m on three!</p>
              <p className="nn-say" style={{ "--n": 2 } as React.CSSProperties}>Then read faster.</p>
            </div>
            <h3>Talk it over</h3>
            <p>Start a community around a book or a genre, share posts, and message the friends you make there.</p>
          </article>

          <article className="nn-door nn-reveal">
            <div className="nn-doorway nn-ask" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/bookworm.webp" alt="" loading="lazy" style={{ objectPosition: "50% 32%" }} />
              <p className="nn-slip">
                <small>You ask NestBot</small>
                Something old, strange and short?
              </p>
            </div>
            <h3>Ask the librarian</h3>
            <p>NestBot knows what is on the shelves. Describe your mood and it finds you something to read.</p>
          </article>

          <article className="nn-door nn-reveal">
            <div className="nn-doorway nn-play" aria-hidden>
              <div className="nn-chess">
                {Array.from({ length: 64 }, (_, i) => (
                  <i key={i} className={(i + Math.floor(i / 8)) % 2 ? "nn-dark" : ""}>
                    {PIECES[i] && <b className={i === 42 ? "nn-knight" : i > 27 ? "nn-white" : ""}>{PIECES[i] + "\uFE0E"}</b>}
                  </i>
                ))}
              </div>
            </div>
            <h3>Play between chapters</h3>
            <p>Challenge a friend or a bot to chess, or see how much you remember in the literary trivia round.</p>
          </article>
        </div>
      </div>
    </section>
  );
}
