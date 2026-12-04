"use client";

/** Last resort when even the site frame can't load. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ background: "#0c0d0f", color: "#f3f0e8", fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem" }}>
        <h1 style={{ textTransform: "uppercase" }}>Back shortly</h1>
        <p style={{ color: "#a3a29c" }}>Team Gondal can&apos;t load right now. Try again in a moment.</p>
        <button onClick={reset} style={{ marginTop: "1rem", background: "#ffd100", border: 0, padding: ".75rem 1.25rem", fontWeight: 700 }}>
          Try again
        </button>
      </body>
    </html>
  );
}
