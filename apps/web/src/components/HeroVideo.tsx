"use client";

import { useState } from "react";
import type { HeroClip } from "@tg/contracts";
import { useSystemCalm } from "@/themes/game/world";
import { usePrefs } from "@/themes/prefs";
import { ClipReel } from "./ClipReel";

/**
 * The clips behind the home page title, with a credit for the one playing. Muted, no controls.
 * Motion: Calm or Off, or a system that asks for reduced motion, gets a still instead.
 */
export function HeroVideo({ clips }: { clips: HeroClip[] }) {
  const [clip, setClip] = useState<HeroClip | null>(clips[0] ?? null);
  const { motion } = usePrefs();
  const systemCalm = useSystemCalm();
  const still = motion !== "full" || systemCalm;

  return (
    <>
      <ClipReel clips={clips} still={still} onClip={setClip} />
      {!still && clip && (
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
