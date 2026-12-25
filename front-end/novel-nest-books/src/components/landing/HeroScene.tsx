import React from "react";
import { preload } from "react-dom";

/** One design unit of the 1600-wide hero stage. */
const u = (n: number) => `calc(var(--u) * ${n})`;
const box = (x: number, y: number, w: number, h: number): React.CSSProperties => ({
  left: u(x),
  top: u(y),
  width: u(w),
  height: u(h),
});
const vars = (v: Record<string, string | number>) => v as React.CSSProperties;

type Room = {
  x: number;
  y: number;
  w: number;
  h: number;
  img: string;
  focus: string;
  zoom?: number;
  arch?: boolean;
  caption: string;
  alt: string;
};

type Building = {
  x: number;
  y: number;
  w: number;
  color: string;
  title: string;
  arabic?: boolean;
  titleY: number;
  size: number;
  rooms: Room[];
};

const GROUND = 860;

const BACK: Building[] = [
  {
    x: 232, y: 262, w: 226, color: "#1f5a4c", title: "كليلة ودمنة", arabic: true, titleY: 18, size: 34,
    rooms: [
      { x: 34, y: 92, w: 158, h: 330, img: "bookworm", focus: "50% 30%", arch: true, caption: "Carl Spitzweg, The Bookworm", alt: "An old man on a library ladder, reading with books tucked under his arm" },
    ],
  },
  {
    x: 1112, y: 236, w: 300, color: "#2b4468", title: "The Odyssey", titleY: 30, size: 31,
    rooms: [
      { x: 34, y: 92, w: 232, h: 226, img: "candle", focus: "46% 60%", zoom: 1.08, caption: "Carl Holsøe, Reading by Candlelight", alt: "A woman reading at a table beside tulips" },
      { x: 34, y: 348, w: 232, h: 210, img: "girl", focus: "30% 70%", zoom: 1.12, caption: "Carl Holsøe, Interior with a Girl Reading", alt: "A girl reading by a tall window" },
    ],
  },
];

const FRONT: Building[] = [
  {
    x: 482, y: 158, w: 330, color: "#7f2c2f", title: "ألف ليلة وليلة", arabic: true, titleY: 16, size: 42,
    rooms: [
      { x: 36, y: 104, w: 258, h: 244, img: "scribe", focus: "55% 45%", zoom: 1.05, caption: "Ludwig Deutsch, The Scribe, 1894", alt: "A scribe in Cairo deep in thought, papers at his feet" },
      { x: 36, y: 380, w: 258, h: 230, img: "philosopher", focus: "36% 60%", zoom: 1.1, caption: "Rembrandt, Philosopher in Meditation", alt: "An old philosopher by a glowing window and a spiral stair" },
    ],
  },
  {
    x: 846, y: 112, w: 238, color: "#b5763a", title: "Don Quixote", titleY: 34, size: 30,
    rooms: [
      { x: 34, y: 100, w: 170, h: 286, img: "scholar", focus: "56% 62%", zoom: 1.1, arch: true, caption: "Ludwig Deutsch, The Scholar, 1901", alt: "A scholar resting on a cushioned bench with a book in hand" },
      { x: 34, y: 420, w: 170, h: 220, img: "jerome", focus: "50% 55%", zoom: 1.25, arch: true, caption: "Antonello da Messina, Saint Jerome in His Study", alt: "Saint Jerome reading at a raised wooden desk" },
    ],
  },
];

function BookBuilding({ b, i }: { b: Building; i: number }) {
  return (
    <div className="nn-building" style={{ ...box(b.x, b.y, b.w, GROUND - b.y), ...vars({ "--c": b.color, "--i": i }) }}>
      <div className="nn-building-in">
        <div className="nn-pages-top" />
        <div className="nn-pages-side" />
        <div className="nn-cover">
          <div className="nn-gilt" />
          <div
            className={`nn-booktitle ${b.arabic ? "nn-arabic" : ""}`}
            lang={b.arabic ? "ar" : undefined}
            style={{ top: u(b.titleY), fontSize: u(b.size) }}
          >
            {b.title}
          </div>
          {b.rooms.map((r, k) => (
            <figure
              key={r.img}
              className={`nn-room ${r.arch ? "nn-arch" : ""}`}
              style={{ ...box(r.x, r.y, r.w, r.h), ...vars({ "--k": i * 2 + k }) }}
            >
              <div className="nn-room-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/landing/${r.img}.webp`}
                  alt={r.alt}
                  style={{ objectPosition: r.focus, transformOrigin: r.focus, ...vars({ "--z": r.zoom ?? 1 }) }}
                />
                <span className="nn-lamplight" />
              </div>
              <figcaption>{r.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}

function Lying({ x, y, w, h, color, title, arabic }: { x: number; y: number; w: number; h: number; color: string; title: string; arabic?: boolean }) {
  return (
    <div className="nn-lying" style={{ ...box(x, y, w, h), ...vars({ "--c": color }) }}>
      <span className={arabic ? "nn-arabic" : ""} lang={arabic ? "ar" : undefined} style={{ fontSize: u(Math.min(h, 70) * (arabic ? 0.5 : 0.36)) }}>
        {title}
      </span>
    </div>
  );
}

function Cat() {
  return (
    <svg className="nn-alive" viewBox="0 0 100 110" style={box(96, 468, 94, 103)} aria-hidden>
      <path className="nn-tail" d="M64 100 C94 102 96 72 82 60" fill="none" stroke="#1d1520" strokeWidth="7" strokeLinecap="round" />
      <path d="M22 108 C12 84 20 56 32 46 C22 40 20 28 22 20 L20 4 L33 13 C38 11 46 11 51 13 L64 4 L62 20 C64 30 61 40 53 46 C67 58 74 84 66 108 Z" fill="#1d1520" />
      <path d="M58 52 C68 66 70 86 66 106 M52 13 L63 5 L61 20" fill="none" stroke="#f0a86a" strokeOpacity=".6" strokeWidth="1.6" />
    </svg>
  );
}

function Quill() {
  return (
    <svg className="nn-alive" viewBox="0 0 120 190" style={box(1440, 396, 112, 177)} aria-hidden>
      <g className="nn-feather">
        <path d="M58 142 C52 92 62 34 104 4 C112 48 98 100 64 128 Z" fill="#f3e6cf" />
        <path d="M58 146 C62 96 78 46 104 4" fill="none" stroke="#b99f76" strokeWidth="2" />
        <path d="M64 108 L88 88 M66 90 L94 66 M70 72 L99 46" stroke="#cdb68f" strokeWidth="1.4" />
      </g>
      <path d="M34 142 H82 V152 C98 156 102 168 100 188 H16 C14 168 18 156 34 152 Z" fill="#1b2438" />
      <path d="M30 138 H86 V146 H30 Z" fill="#c1954d" />
      <path d="M26 176 C25 166 30 160 38 158" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Lantern({ x, len, s = 1, i }: { x: number; len: number; s?: number; i: number }) {
  return (
    <div className="nn-lantern" style={{ left: u(x), top: u(-10), ...vars({ "--i": i }) }}>
      <span className="nn-chain" style={{ height: u(len) }} />
      <svg viewBox="0 0 60 96" style={{ width: u(48 * s), height: u(77 * s) }} aria-hidden>
        <path d="M30 0 V10 M18 24 C18 12 42 12 42 24 Z" fill="#8a5a26" stroke="#8a5a26" strokeWidth="3" />
        <path d="M12 26 H48 L54 40 L44 80 H16 L6 40 Z" fill="#ffcf73" />
        <path d="M12 26 H48 L54 40 L44 80 H16 L6 40 Z M22 26 L18 40 L24 80 M38 26 L42 40 L36 80 M6 40 H54" fill="none" stroke="#7c4d1e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M14 80 H46 L40 90 H20 Z" fill="#8a5a26" />
      </svg>
      <i />
    </div>
  );
}

const minaret = (x: number, h: number) => {
  const t = Math.round(h * 0.28);
  return `M${x} 300 V${300 - h} h-4 v-7 h5 v-${t} h-3 v-6 h4 q6 -18 10 0 h4 v6 h-3 v${t} h5 v7 h-4 V300 Z`;
};
const dome = (x: number, w: number, h: number) => {
  const n = (v: number) => v.toFixed(1);
  const b = 300 - h;
  return `M${x} 300 V${b} C${n(x - w * 0.08)} ${n(b - w * 0.62)} ${n(x + w * 0.42)} ${n(b - w * 0.72)} ${n(x + w / 2)} ${n(b - w * 0.98)} C${n(x + w * 0.58)} ${n(b - w * 0.72)} ${n(x + w * 1.08)} ${n(b - w * 0.62)} ${x + w} ${b} V300 Z`;
};
const SKYLINE = [
  minaret(60, 130), dome(96, 74, 70), minaret(196, 104), minaret(432, 150), dome(470, 60, 100),
  minaret(822, 170), dome(1050, 84, 92), minaret(1092, 196), minaret(1404, 176), dome(1436, 92, 78), minaret(1548, 128),
  "M0 300 V244 H40 V232 H150 V250 H260 V236 H340 V252 H470 V226 H620 V246 H820 V230 H980 V244 H1130 V222 H1260 V246 H1390 V230 H1500 V246 H1600 V300 Z",
].join(" ");

/** Distant domes and minarets, drawn as one silhouette. */
function Skyline() {
  return (
    <svg viewBox="0 0 1600 300" style={box(0, 330, 1600, 300)} aria-hidden>
      <defs>
        <linearGradient id="nn-sk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5d3552" />
          <stop offset=".72" stopColor="#965a66" stopOpacity=".85" />
          <stop offset="1" stopColor="#a8636a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={SKYLINE} fill="url(#nn-sk)" />
    </svg>
  );
}

function Palm({ x, y, s, i }: { x: number; y: number; s: number; i: number }) {
  return (
    <svg className="nn-palm" viewBox="-150 -140 300 520" style={{ ...box(x, y, 300 * s, 520 * s), ...vars({ "--i": i }) }} aria-hidden>
      <path d="M-7 0 C4 130 -14 250 -20 380 H18 C20 250 22 120 8 0 Z" fill="#2a1a28" />
      <g className="nn-fronds">
        {[-164, -140, -112, -84, -58, -30, -8, 14].map((a) => (
          <g key={a} transform={`rotate(${a})${a < -90 ? " scale(1 -1)" : ""}`}>
            <path d="M0 0 C46 -26 100 -20 138 22 C104 8 84 10 74 20 C64 6 52 6 44 14 C34 2 18 2 0 8 Z" fill="#33243a" />
            <path d="M0 0 C46 -26 100 -20 138 22" fill="none" stroke="#d9835f" strokeOpacity=".4" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}

const IVY_TONES = ["#27463a", "#35594a", "#47705a", "#1d352e", "#5f8463"];

/** Ivy leaves scattered over a ledge. Seeded so server and client markup agree. */
function Ivy({ x, y, w, h, seed, n }: { x: number; y: number; w: number; h: number; seed: number; n: number }) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const leaves = Array.from({ length: n }, () => {
    const px = rnd() * w;
    const drop = Math.pow(rnd(), 1.9) * (0.35 + 0.65 * Math.abs(Math.sin(px * 0.045 + seed)));
    const scale = 0.5 + rnd() * 0.6;
    const turn = rnd() * 360;
    return {
      t: `translate(${px.toFixed(1)} ${(8 + drop * (h - 20)).toFixed(1)}) rotate(${turn.toFixed(0)}) scale(${scale.toFixed(2)})`,
      f: IVY_TONES[Math.floor(rnd() * IVY_TONES.length)],
    };
  });
  return (
    <svg className="nn-ivy" viewBox={`0 0 ${w} ${h}`} style={box(x, y, w, h)} aria-hidden>
      {leaves.map((l, i) => (
        <path key={i} transform={l.t} fill={l.f} d="M0 -10 C7 -8 10 0 0 11 C-10 0 -7 -8 0 -10 Z" />
      ))}
    </svg>
  );
}

/** Open books crossing the sky, flapping their pages. */
const BIRDS = [
  { y: 120, s: 1, dur: 34, delay: -6 },
  { y: 190, s: 0.62, dur: 46, delay: -30 },
  { y: 84, s: 0.74, dur: 40, delay: -19 },
  { y: 250, s: 0.46, dur: 58, delay: -44 },
];

function Layer({ p, m, children }: { p: number; m: number; children: React.ReactNode }) {
  return <div className="nn-layer" data-p={p} data-m={m}>{children}</div>;
}

export default function HeroScene() {
  // CSS backgrounds are found late; ask for these with the page itself.
  preload("/landing/sky.webp", { as: "image", fetchPriority: "high" });
  preload("/landing/leather.webp", { as: "image", fetchPriority: "high" });

  return (
    <section className="nn-hero" aria-label="A city of giant books at dusk, with a reader in every window">
      <div className="nn-stage">
        <Layer p={0.12} m={6}><div className="nn-sky" /></Layer>
        <Layer p={0.2} m={12}><Skyline /></Layer>
        <Layer p={0.1} m={20}>
          {BIRDS.map((b, i) => (
            <div key={i} aria-hidden className="nn-bird" style={{ top: u(b.y), ...vars({ "--s": b.s, "--dur": `${b.dur}s`, "--delay": `${b.delay}s` }) }}>
              <svg className="nn-bird-in" viewBox="-42 -30 84 60">
                {[1, -1].map((side) => (
                  <g key={side} transform={`scale(${side} 1)`}>
                    <g className="nn-wing">
                      <path d="M0 6 C9 -13 26 -18 40 -11 L39 -6 C26 -11 11 -5 0 11 Z" fill="#8a3f3a" />
                      <path d="M0 3 C8 -16 25 -21 39 -14 L38 -8 C25 -14 10 -8 0 9 Z" fill="#fbeed2" />
                      <path d="M1 5 C10 -11 25 -16 37 -11" fill="none" stroke="#a98d6b" strokeWidth="1" />
                    </g>
                  </g>
                ))}
              </svg>
            </div>
          ))}
        </Layer>
        <Layer p={0.06} m={18}>
          <Palm x={-40} y={210} s={0.98} i={0} />
          <Palm x={1370} y={176} s={0.92} i={1} />
          {BACK.map((b, i) => <BookBuilding key={b.title} b={b} i={i + 2} />)}
          <Ivy x={226} y={248} w={150} h={34} seed={71} n={64} />
          <Ivy x={220} y={250} w={40} h={230} seed={77} n={62} />
          <Ivy x={1290} y={222} w={136} h={34} seed={913} n={60} />
          <Ivy x={1394} y={226} w={44} h={250} seed={19} n={70} />
        </Layer>
        <Layer p={0} m={28}>
          {FRONT.map((b, i) => <BookBuilding key={b.title} b={b} i={i} />)}
          <Ivy x={474} y={142} w={170} h={36} seed={337} n={78} />
          <Ivy x={468} y={146} w={44} h={300} seed={331} n={84} />
          <Ivy x={990} y={96} w={112} h={32} seed={57} n={54} />
          <Ivy x={1066} y={100} w={42} h={230} seed={53} n={66} />
        </Layer>
        <Layer p={-0.07} m={42}>
          <Lying x={-24} y={704} w={322} h={110} color="#4b2438" title="Moby-Dick" />
          <Lying x={-12} y={634} w={262} h={70} color="#c08a43" title="رباعيات الخيام" arabic />
          <Lying x={-20} y={570} w={240} h={64} color="#2f6470" title="Frankenstein" />
          <Cat />
          <Lying x={1330} y={700} w={296} h={114} color="#8c3222" title="Anna Karenina" />
          <Lying x={1372} y={636} w={240} h={64} color="#1f5a4c" title="Emma" />
          <Lying x={1350} y={572} w={262} h={64} color="#d0a04c" title="المقدمة" arabic />
          <Quill />
        </Layer>
        <Layer p={-0.1} m={54}>
          <Lantern x={446} len={150} i={0} />
          <Lantern x={1100} len={250} s={0.86} i={1} />
          <Lantern x={814} len={64} s={0.62} i={2} />
        </Layer>
      </div>
      <canvas className="nn-motes" aria-hidden />
      <div className="nn-vignette" aria-hidden />
      <div className="nn-scallop" aria-hidden />
    </section>
  );
}
