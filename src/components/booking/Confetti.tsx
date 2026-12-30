"use client";

import { useEffect, useRef } from "react";

const PALETTE = [
  "--marigold",
  "--naga",
  "--sky",
  "--jade",
  "--magenta",
  "--indigo",
  "--clay",
];

type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  colour: string;
  round: boolean;
};

/**
 * One celebratory burst, drawn on a canvas and then gone.
 *
 * Two cannons from the lower corners, in the eight state colours, with a
 * little air resistance and flutter so the pieces fall like paper rather
 * than stones. It never captures a click, it removes itself when the last
 * piece is off screen, and with reduced motion asked for it does not run.
 */
export function Confetti({ pieces = 180 }: { pieces?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const styles = getComputedStyle(document.documentElement);
    const colours = PALETTE.map(
      (v) => styles.getPropertyValue(v).trim() || "#c4a88a",
    );
    const W = window.innerWidth;
    const H = window.innerHeight;

    const all: Piece[] = Array.from({ length: pieces }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 40;
      const speed = 11 + Math.random() * 9;
      const rad = (angle * Math.PI) / 180;
      return {
        x: fromLeft ? -10 : W + 10,
        y: H * 0.85,
        vx: Math.cos(rad) * speed * (W < 640 ? 0.7 : 1),
        vy: Math.sin(rad) * speed,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        tilt: Math.random() * Math.PI,
        tiltSpeed: 0.05 + Math.random() * 0.08,
        colour: colours[i % colours.length],
        round: Math.random() < 0.25,
      };
    });

    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame++;
      ctx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of all) {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.32;
        p.x += p.vx + Math.sin(p.tilt) * 0.6;
        p.y += p.vy;
        p.angle += p.spin;
        p.tilt += p.tiltSpeed;
        if (p.y < H + 40) alive++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.colour;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      if (alive > 0 && frame < 600) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [pieces]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[90] size-full print:hidden"
    />
  );
}
