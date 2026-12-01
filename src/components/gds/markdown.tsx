// Lightweight, safe text renderer for AI output (no HTML injection): keeps line breaks, headings and bullets readable.
export function TextBlock({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const t = line.trimEnd();
        if (!t.trim()) return <div key={i} className="h-2" />;
        const h = /^(#{1,6})\s+(.*)$/.exec(t);
        if (h) return <p key={i} className="pt-2 font-semibold text-foreground">{h[2]?.replace(/\*\*/g, "")}</p>;
        const b = /^\s*[-*•]\s+(.*)$/.exec(t);
        if (b) return <p key={i} className="pl-4 before:-ml-3 before:mr-1.5 before:content-['•'] before:text-primary">{b[1]?.replace(/\*\*/g, "")}</p>;
        return <p key={i}>{t.replace(/\*\*/g, "")}</p>;
      })}
    </div>
  );
}
