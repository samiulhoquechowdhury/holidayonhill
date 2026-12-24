"use client";

import Image from "next/image";
import { createContext, use, useEffect, useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/cn";
import { heroReel } from "@/config/showcase";

/**
 * The hero's background film — the client's reel, clip after clip, on a loop,
 * full-bleed behind the masthead and the headline.
 *
 * The loading contract:
 *
 *  - Every clip's `<video>` is in the server HTML, so the first one starts
 *    downloading as the page parses rather than after hydration. Only the
 *    first is `preload="auto"`; the rest are asked for once it is playing, so
 *    they never compete with it for bandwidth.
 *  - The only picture painted before playback is the first clip's own opening
 *    frame (`reel.first`, 22KB). The video then fades in *over its own first
 *    frame*, so nothing visibly changes — there is no unrelated photograph that
 *    flashes up on first load and is swapped out.
 *  - Playback is started from an effect with `muted` set as a property. React
 *    does not serialise `muted` into server HTML, and without it iOS refuses
 *    to autoplay, so the `autoPlay` attribute alone is not reliable.
 *  - When a clip ends the next one plays from the start and crossfades in over
 *    the last frame of the one before. After the last clip it wraps around.
 *  - Under reduced motion nothing plays. The still is the hero.
 *
 * The footage drifts down a little slower than the page as you scroll past —
 * a scrubbed parallax on the media layer only, so the type stays put.
 */
type Reel = {
  clips: readonly { src: string; place: string }[];
  first: string;
  alt: string;
};

const ClipContext = createContext<Reel["clips"][number] | null>(null);

/**
 * The place name of the clip on screen. Rendered by the (server) hero inside
 * `HeroFilm`'s children, it follows the reel as it changes clip.
 */
export function HeroFilmPlace() {
  return use(ClipContext)?.place ?? null;
}

export function HeroFilm({
  reel = heroReel,
  className,
  children,
}: {
  reel?: Reel;
  className?: string;
  /**
   * The hero's content, laid over the film. `<HeroFilmPlace />` anywhere in
   * here shows the playing clip's place.
   */
  children?: React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  const [started, setStarted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  // Start the first clip once, unless motion is reduced.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const first = videos.current[0];
    if (!first) return;
    first.muted = true;
    first.play().catch(() => {
      // Autoplay refused (power saving, data saver). The still stays up.
    });
  }, []);

  function onPlaying(i: number) {
    if (i !== 0 || started) return;
    setStarted(true);
    // The first clip is running; now let the rest buffer behind it.
    for (const v of videos.current.slice(1)) {
      if (v && v.preload !== "auto") {
        v.preload = "auto";
        v.load();
      }
    }
  }

  function onEnded(i: number) {
    const next = (i + 1) % reel.clips.length;
    const v = videos.current[next];
    if (!v) return;
    v.muted = true;
    v.currentTime = 0;
    v.play().catch(() => {});
    setActive(next);
  }

  useGSAP(
    () => {
      const root = rootRef.current;
      const media = mediaRef.current;
      if (!root || !media || prefersReducedMotion()) return;

      gsap.to(media, {
        yPercent: 18,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    },
    { scope: rootRef },
  );

  const single = reel.clips.length === 1;

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate overflow-hidden bg-night", className)}
    >
      <div
        ref={mediaRef}
        aria-hidden="true"
        className="absolute inset-0 -z-10 will-change-transform"
      >
        {/* The first clip's own opening frame — not a separate photograph. */}
        <Image
          src={reel.first}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        {reel.clips.map((clip, i) => (
          <video
            key={clip.src}
            ref={(el) => {
              videos.current[i] = el;
            }}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-[1200ms] ease-brand",
              started && active === i ? "opacity-100" : "opacity-0",
            )}
            src={clip.src}
            muted
            playsInline
            loop={single}
            preload={i === 0 ? "auto" : "none"}
            onPlaying={() => onPlaying(i)}
            onEnded={() => onEnded(i)}
            tabIndex={-1}
          />
        ))}

        {/* Scrim: darker at the top for the masthead and headline, darker
            again at the foot for the cards, lighter through the middle so
            the footage still reads as footage. */}
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(20_18_15/0.62)_0%,rgb(20_18_15/0.35)_45%,rgb(20_18_15/0.25)_65%,rgb(20_18_15/0.6)_100%)]" />
      </div>

      <span className="sr-only">{reel.alt}</span>

      <ClipContext value={reel.clips[active] ?? null}>{children}</ClipContext>
    </div>
  );
}
