"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Amiri, Young_Serif } from "next/font/google";
import { ArrowRight, BookOpen } from "lucide-react";
import HeroScene from "./HeroScene";
import HistoryBook from "./HistoryBook";
import FirstLines from "./FirstLines";
import Rooms from "./Rooms";
import { useLandingMotion } from "@/lib/hooks/useLandingMotion";
import "./landing.css";

const display = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--nn-display" });
const arabic = Amiri({ weight: ["400", "700"], subsets: ["arabic"], variable: "--nn-arabic" });

export default function LandingView() {
  const root = useRef<HTMLDivElement>(null);
  useLandingMotion(root);

  return (
    <div ref={root} className={`nn ${display.variable} ${arabic.variable}`}>
      <header className="nn-header">
        <Link href="/" className="nn-logo"><BookOpen aria-hidden /> NovelNest</Link>
        <nav aria-label="Main">
          <a href="#history">History</a>
          <a href="#library">First lines</a>
          <a href="#rooms">Inside</a>
        </nav>
        <div className="nn-actions">
          <Link href="/login" className="nn-signin">Sign in</Link>
          <Link href="/register" className="nn-btn nn-btn-light">Get started</Link>
        </div>
      </header>

      <main>
        <HeroScene />

        <section className="nn-intro">
          <div className="nn-wrap nn-intro-in">
            <h1>
              <span className="nn-line"><span>Come home to</span></span>{" "}
              <span className="nn-line"><span>a good book.</span></span>
            </h1>
            <div className="nn-intro-side">
              <p>Free books in Arabic and English, and <strong>good company to read them with.</strong></p>
              <div className="nn-cta">
                <div className="nn-faces" aria-hidden>
                  {[0, 1, 2, 3].map((n) => <i key={n} style={{ backgroundPosition: `${(n * 100) / 3}% 0` }} />)}
                  <i className="nn-you">you</i>
                </div>
                <Link href="/register" className="nn-btn nn-btn-dark">Start reading <ArrowRight aria-hidden /></Link>
              </div>
            </div>
          </div>
        </section>

        <HistoryBook />
        <FirstLines />
        <Rooms />

        <section className="nn-end">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/candle.webp" alt="A woman reading by candlelight" loading="lazy" />
          <div className="nn-flame" aria-hidden />
          <div className="nn-wrap">
            <h2 className="nn-reveal">We left the light on.</h2>
            <Link href="/register" className="nn-btn nn-btn-light nn-reveal">Start reading <ArrowRight aria-hidden /></Link>
          </div>
        </section>
      </main>

      <footer className="nn-footer">
        <div className="nn-wrap">
          <span className="nn-logo"><BookOpen aria-hidden /> NovelNest</span>
          <p>
            Paintings by al-Wasiti, Antonello da Messina, Rembrandt, Vermeer, Spitzweg, Church, Deutsch, Holsøe and Hammershøi, all in the
            public domain. Images from Wikimedia Commons and the Cleveland Museum of Art.
          </p>
          <span>&copy; {new Date().getFullYear()} NovelNest</span>
        </div>
      </footer>
    </div>
  );
}
