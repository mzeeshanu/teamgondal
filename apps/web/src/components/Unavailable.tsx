/** Shown only in the build's placeholder pages, before the first real render replaces them. */
export function Unavailable() {
  return (
    <div className="px-4 py-24 md:px-8 xl:px-12">
      <p className="rounded-xl border border-dashed border-line p-8 text-muted">This page is loading its data. Refresh in a moment.</p>
    </div>
  );
}
