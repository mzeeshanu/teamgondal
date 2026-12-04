"use client";

/** When a page can't get its data and has no earlier copy to show. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="px-4 py-24 md:px-8 xl:px-12">
      <p className="kicker">Pit stop</p>
      <h1 className="font-display mt-3 text-4xl font-black md:text-5xl">
        Back <span className="text-racing">shortly</span>
      </h1>
      <p className="mt-4 max-w-xl text-muted">This page can&apos;t load its data right now. Try again in a moment.</p>
      <button onClick={reset} className="mt-6 rounded-md bg-racing px-5 py-3 font-bold text-ink hover:brightness-110">
        Try again
      </button>
    </div>
  );
}
