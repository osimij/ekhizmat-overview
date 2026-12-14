/** Sandboxed preview of rendered template HTML (no scripts, no referrer). */
export function DocumentFrame({ title, srcDoc, height = 520 }: { title: string; srcDoc: string; height?: number }) {
  return (
    <iframe
      title={title}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={srcDoc}
      style={{ height }}
      className="w-full rounded-14 border border-line-in bg-field"
    />
  );
}
