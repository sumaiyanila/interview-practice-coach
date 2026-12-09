"use client";

import { useEffect } from "react";
import { useRealtimeInterview } from "@/hooks/use-realtime-interview";
import type { InterviewConfig, TranscriptTurn } from "@/lib/types";
import { Transcript } from "./Transcript";

type Props = {
  config: InterviewConfig;
  onFinish: (turns: TranscriptTurn[]) => void;
  onCancel: () => void;
};

export function InterviewScreen({ config, onFinish, onCancel }: Props) {
  const rt = useRealtimeInterview();
  const { start, stop } = rt;

  useEffect(() => {
    void start(config);
    return () => {
      stop();
    };
    // Start once per mount; config never changes while this screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mode =
    rt.state === "error"
      ? "error"
      : rt.state !== "live"
        ? "connecting"
        : rt.interviewerSpeaking
          ? "speaking"
          : rt.muted
            ? "muted"
            : "listening";

  const status = {
    error: "Interview stopped",
    connecting: "Connecting…",
    speaking: "Sam is speaking",
    muted: "Your microphone is muted",
    listening: "Your turn. Answer out loud.",
  }[mode];

  return (
    <section className="interview" aria-label="Live interview">
      <div className="stage">
        <div className="orb" data-mode={mode} style={{ "--level": rt.level } as React.CSSProperties}>
          <div className="orb-core" />
        </div>
        <p className="status" role="status">
          {status}
        </p>
        <p className="role-line">
          {config.role}, {config.type} interview, {config.difficulty} difficulty
        </p>

        {rt.state === "error" ? (
          <div className="error" role="alert">
            <p>{rt.error}</p>
            <button className="btn secondary" onClick={onCancel}>
              Back to setup
            </button>
          </div>
        ) : (
          <div className="controls">
            <button
              className="btn secondary"
              onClick={rt.toggleMute}
              aria-pressed={rt.muted}
              disabled={rt.state !== "live"}
            >
              {rt.muted ? "Unmute microphone" : "Mute microphone"}
            </button>
            <button className="btn danger" onClick={() => onFinish(rt.stop())}>
              End interview
            </button>
          </div>
        )}
        {rt.state !== "error" && rt.error && (
          <p className="error-inline" role="alert">
            {rt.error}
          </p>
        )}
      </div>

      <div className="transcript">
        <h2>Transcript</h2>
        <Transcript turns={rt.turns} live />
      </div>
    </section>
  );
}
