"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HeroClip } from "@tg/contracts";

/** How the next clip comes in. Each is a Web Animation on the incoming video, over the one leaving. */
const transitions: Record<string, Keyframe[]> = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  zoom: [
    { opacity: 0, transform: "scale(1.3)", filter: "blur(10px)" },
    { opacity: 1, transform: "scale(1)", filter: "blur(0)" },
  ],
  whip: [
    { transform: "translateX(100%)", filter: "blur(14px)" },
    { transform: "translateX(0)", filter: "blur(0)" },
  ],
  wipe: [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0)" }],
  wipeBack: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
  slant: [{ clipPath: "polygon(120% 0, 140% 0, 140% 100%, 100% 100%)" }, { clipPath: "polygon(-20% 0, 140% 0, 140% 100%, -40% 100%)" }],
  iris: [{ clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)" }],
  split: [{ clipPath: "inset(50% 0 50% 0)" }, { clipPath: "inset(0 0 0 0)" }],
};
const names = Object.keys(transitions);
const TRANSITION_MS = 1100;
/** Start the next clip this long before the current one ends, so the transition covers the cut. */
const LEAD_S = 0.9;

function shuffled(n: number, avoidFirst?: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  // A new round never starts with the clip that just played.
  if (n > 1 && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]];
  return a;
}

/**
 * Muted clips one after another in a shuffled order (reshuffled every round), each brought in with a
 * different transition. Plays only while it's on screen and `active`; `still` shows a poster instead
 * (reduced motion, Settings › Motion). Nothing downloads until a clip is about to play. Until a video has
 * a frame it is see-through, so the poster underneath shows (the portrait one on upright screens).
 */
export function ClipReel({
  clips,
  active = true,
  still = false,
  onClip,
}: {
  clips: HeroClip[];
  active?: boolean;
  still?: boolean;
  onClip?: (clip: HeroClip) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const order = useRef<number[]>(clips.map((_, i) => i));
  const step = useRef(0);
  const leaving = useRef(false);
  const lastFx = useRef("");
  const [cur, setCur] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const playing = active && onScreen && !still && !failed && clips.length > 0;

  // Shuffle once on the client (the server render always starts on the first clip).
  useEffect(() => {
    order.current = shuffled(clips.length);
    step.current = 0;
    setCur(order.current[0] ?? 0);
  }, [clips.length]);

  useEffect(() => {
    if (clips[cur]) onClip?.(clips[cur]);
  }, [cur, clips, onClip]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting && document.visibilityState === "visible"));
    io.observe(el);
    const vis = () => setOnScreen(document.visibilityState === "visible" && el.getClientRects().length > 0);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const advance = useCallback(() => {
    if (leaving.current || clips.length < 2) return;
    leaving.current = true;
    step.current++;
    if (step.current >= order.current.length) {
      order.current = shuffled(clips.length, order.current[order.current.length - 1]);
      step.current = 0;
    }
    setPrev(cur);
    setCur(order.current[step.current]);
  }, [cur, clips.length]);

  // Play the current clip, bring it in, and warm up the next one.
  useEffect(() => {
    const video = videos.current[cur];
    videos.current.forEach((v, i) => {
      if (v && i !== cur && i !== prev) v.pause();
    });
    if (!video) return;
    if (!playing) {
      video.pause();
      return;
    }
    video.muted = true;
    if (prev !== null) video.currentTime = 0;
    video.play().catch(() => setFailed(true));

    if (prev !== null && leaving.current) {
      const pick = names.filter((n) => n !== lastFx.current)[Math.floor(Math.random() * (names.length - 1))];
      lastFx.current = pick;
      const off = document.documentElement.dataset.motion === "off";
      const anim = off ? null : video.animate(transitions[pick], { duration: TRANSITION_MS, easing: "cubic-bezier(.7,0,.2,1)" });
      const done = () => {
        videos.current[prev]?.pause();
        setPrev(null);
        leaving.current = false;
      };
      if (anim) anim.onfinish = done;
      else done();
    }

    const nextIndex = order.current[(step.current + 1) % order.current.length];
    const next = videos.current[nextIndex];
    if (next && next.preload !== "auto") {
      next.preload = "auto";
      next.load();
    }
    // `prev` only changes together with `cur`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, playing]);

  const first = clips[order.current[0] ?? 0];
  return (
    <div ref={root} className="absolute inset-0 isolate overflow-hidden" aria-hidden="true">
      {first && <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(/clips/${first.name}.jpg)` }} />}
      {/* Portrait screens get the reframed still on top; if a clip has none yet, the landscape one shows through. */}
      {first && <div className="absolute inset-0 bg-cover bg-center landscape:hidden" style={{ backgroundImage: `url(/clips/${first.name}-p.jpg)` }} />}
      {!still &&
        clips.map((c, i) => (
          <video
            key={c.name}
            ref={(el) => {
              videos.current[i] = el;
            }}
            muted
            playsInline
            preload="none"
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (i === cur && v.duration && v.duration - v.currentTime < LEAD_S) advance();
            }}
            onEnded={() => {
              if (i !== cur) return;
              if (clips.length < 2) {
                const v = videos.current[i];
                if (v) {
                  v.currentTime = 0;
                  void v.play().catch(() => {});
                }
              } else advance();
            }}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ zIndex: i === cur ? 2 : i === prev ? 1 : 0, opacity: i === cur || i === prev ? 1 : 0 }}
          >
            {/* Phones held upright get a 9:16 cut that follows the action; a clip without one falls through to the next source. */}
            <source src={`/clips/${c.name}-p.mp4`} type="video/mp4" media="(orientation: portrait)" />
            <source src={`/clips/${c.name}-m.mp4`} type="video/mp4" media="(max-width: 640px)" />
            <source src={`/clips/${c.name}.mp4`} type="video/mp4" />
          </video>
        ))}
    </div>
  );
}
