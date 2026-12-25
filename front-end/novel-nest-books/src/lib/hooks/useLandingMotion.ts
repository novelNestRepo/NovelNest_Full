"use client";

import { useEffect, type RefObject } from "react";

type Mote = { x: number; y: number; r: number; vx: number; vy: number; t: number };

/**
 * Drives the landing page: pointer and scroll parallax (as CSS variables),
 * reveal-on-scroll, the header state, and the drifting lamp dust.
 * Content stays visible without JavaScript and with reduced motion.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const hero = el.querySelector<HTMLElement>(".nn-hero");
    const canvas = el.querySelector<HTMLCanvasElement>(".nn-motes");
    const ctx = canvas?.getContext("2d") ?? null;
    if (!hero || !canvas) return;

    const onHeader = () => el.classList.toggle("nn-scrolled", window.scrollY > hero.offsetHeight - 80);
    onHeader();
    window.addEventListener("scroll", onHeader, { passive: true });

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return () => window.removeEventListener("scroll", onHeader);
    }

    el.classList.add("nn-motion");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("nn-in");
          io.unobserve(e.target);
        }
      }),
      { threshold: 0.15 },
    );
    el.querySelectorAll(".nn-reveal").forEach((n) => io.observe(n));

    let motes: Mote[] = [];
    let w = 0;
    let h = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.min(60, Math.round(w / 24)) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.7,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.08 - Math.random() * 0.26,
        t: Math.random() * 6.28,
      }));
    };
    size();
    window.addEventListener("resize", size);

    let tx = 0;
    let ty = 0;
    let mx = 0;
    let my = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / window.innerWidth - 0.5) * 2;
      ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      mx += (tx - mx) * 0.05;
      my += (ty - my) * 0.05;
      hero.style.setProperty("--mx", mx.toFixed(4));
      hero.style.setProperty("--my", my.toFixed(4));
      hero.style.setProperty("--sy", `${Math.min(window.scrollY, h)}px`);
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.t += 0.02;
        m.x += m.vx + Math.sin(m.t) * 0.12;
        m.y += m.vy;
        if (m.y < -6) { m.y = h + 6; m.x = Math.random() * w; }
        ctx.globalAlpha = 0.3 + 0.4 * (0.5 + 0.5 * Math.sin(m.t * 1.7));
        ctx.fillStyle = "#ffd58a";
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, 6.283);
        ctx.fill();
      }
    };

    // Only animate while the hero is on screen.
    const heroIo = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      hero.classList.toggle("nn-asleep", !e.isIntersecting);
      if (e.isIntersecting) raf = requestAnimationFrame(frame);
    });
    heroIo.observe(hero);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      heroIo.disconnect();
      window.removeEventListener("scroll", onHeader);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
    };
  }, [root]);
}
