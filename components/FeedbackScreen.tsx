"use client";

import { useCallback, useEffect, useState } from "react";
import type { InterviewConfig, SessionFeedback, TranscriptTurn } from "@/lib/types";
import { Transcript } from "./Transcript";

type Props = {
  config: InterviewConfig;
  turns: TranscriptTurn[];
  onRestart: () => void;
};

export function FeedbackScreen({ config, turns, onRestart }: Props) {
  const [feedback, setFeedback] = useState<SessionFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config, turns }),
          signal,
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Couldn't generate feedback.");
        setFeedback(body as SessionFeedback);
      } catch (err) {
        if (signal?.aborted) return;
        setError(err instanceof Error ? err.message : "Couldn't generate feedback.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [config, turns],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return (
    <section className="feedback" aria-labelledby="feedback-title">
      <h1 id="feedback-title">Your feedback</h1>
      <p className="lede">
        {config.role}, {config.type} interview, {config.difficulty} difficulty
      </p>

      {loading && (
        <p className="status" role="status">
          Reviewing your answers…
        </p>
      )}

      {error && (
        <div className="error" role="alert">
          <p>{error}</p>
          <button className="btn secondary" onClick={() => void load()}>
            Try again
          </button>
        </div>
      )}

      {feedback && (
        <>
          <p className="overall">{feedback.overall}</p>

          {feedback.topPriorities.length > 0 && (
            <div className="priorities">
              <h2>Work on these first</h2>
              <ol>
                {feedback.topPriorities.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ol>
            </div>
          )}

          <div className="answers">
            {feedback.answers.map((a, i) => (
              <article key={i} className="answer">
                <h3>{a.question}</h3>
                <p className="summary">
                  <strong>What you said: </strong>
                  {a.answerSummary}
                </p>
                <div className="columns">
                  <div>
                    <h4>Went well</h4>
                    {a.strengths.length ? (
                      <ul>
                        {a.strengths.map((s, j) => (
                          <li key={j}>{s}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="empty">Nothing stood out here.</p>
                    )}
                  </div>
                  <div>
                    <h4>Could be stronger</h4>
                    {a.gaps.length ? (
                      <ul>
                        {a.gaps.map((g, j) => (
                          <li key={j}>{g}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="empty">No clear gaps.</p>
                    )}
                  </div>
                </div>
                <div className="better">
                  <h4>A stronger answer</h4>
                  <p>{a.betterAnswer}</p>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <details className="full-transcript">
        <summary>Read the full transcript</summary>
        <Transcript turns={turns} />
      </details>

      <div className="actions">
        <button className="btn primary" onClick={onRestart}>
          Start another interview
        </button>
      </div>
    </section>
  );
}
