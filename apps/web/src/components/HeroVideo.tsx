"use client";

import { useEffect, useRef, useState } from "react";
import type { HeroClip } from "@tg/contracts";

/**
 * Clips that play one after another behind the home page title, fading between them.
 * Muted, no controls. People who prefer reduced motion get the first clip's still instead.
 */
export function HeroVideo({ clips }: { clips: HeroClip[] }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [current, setCurrent] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      return;
    }
    const video = refs.current[current];
    if (!video) return;
    video.muted = true;
    video.currentTime = 0;
    video.play().catch(() => setStill(true));
    // Start fetching the next clip so the switch is seamless.
    const next = refs.current[(current + 1) % clips.length];
    if (next && next.preload !== "auto") {
      next.preload = "auto";
      next.load();
    }
  }, [current, clips.length]);

  // Pause while the hero is scrolled out of view.
  useEffect(() => {
    const first = refs.current[0]?.parentElement;
    if (!first || still) return;
    const io = new IntersectionObserver(([entry]) => {
      const video = refs.current[current];
      if (!video) return;
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(first);
    return () => io.disconnect();
  }, [current, still]);

  const clip = clips[current];

  return (
    <>
      <div className="absolute inset-0" aria-hidden="true">
        {clips.map((c, i) => (
          <video
            key={c.name}
            ref={(el) => {
              refs.current[i] = el;
            }}
            muted
            playsInline
            // Nothing loads until the effect plays a clip, so reduced-motion visitors download no video.
            preload="none"
            poster={`/clips/${c.name}.jpg`}
            onEnded={() => setCurrent((n) => (n + 1) % clips.length)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              i === current && !still ? "opacity-100" : "opacity-0"
            }`}
          >
            <source src={`/clips/${c.name}-m.mp4`} type="video/mp4" media="(max-width: 640px)" />
            <source src={`/clips/${c.name}.mp4`} type="video/mp4" />
          </video>
        ))}
      </div>
      {!still && (
        <a
          href={`https://www.youtube.com/watch?v=${clip.video}`}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute right-4 bottom-4 z-10 hidden items-center gap-2 rounded-full bg-ink/70 px-3 py-1.5 font-mono text-[11px] tracking-wider text-muted backdrop-blur hover:text-cream sm:flex"
        >
          <span className="text-racing">▶</span>
          {clip.credit} · {clip.title}
        </a>
      )}
    </>
  );
}
