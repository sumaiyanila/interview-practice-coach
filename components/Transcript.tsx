"use client";

import { useEffect, useRef } from "react";
import type { TranscriptTurn } from "@/lib/types";

export function Transcript({ turns, live = false }: { turns: TranscriptTurn[]; live?: boolean }) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (live) endRef.current?.scrollIntoView({ block: "end" });
  }, [turns, live]);

  if (turns.length === 0) {
    return <p className="empty">The conversation will appear here as you talk.</p>;
  }

  return (
    <div role="log" aria-label="Interview transcript">
      {turns.map((t) => (
        <div key={t.id} className={`turn ${t.speaker}`}>
          <div className="turn-name">{t.speaker === "interviewer" ? "Sam" : "You"}</div>
          {t.text ? (
            <p>{t.text}</p>
          ) : (
            <p className="pending">{t.speaker === "candidate" ? "Transcribing…" : "…"}</p>
          )}
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}
