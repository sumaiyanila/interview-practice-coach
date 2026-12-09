"use client";

import { useState } from "react";
import { FeedbackScreen } from "@/components/FeedbackScreen";
import { InterviewScreen } from "@/components/InterviewScreen";
import { SetupScreen } from "@/components/SetupScreen";
import type { InterviewConfig, TranscriptTurn } from "@/lib/types";

type Phase = "setup" | "interview" | "feedback";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("setup");
  const [config, setConfig] = useState<InterviewConfig | null>(null);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);

  return (
    <div className="shell">
      <header className="brand">Interview Practice Coach</header>
      <main>
        {phase === "setup" && (
          <SetupScreen
            onStart={(c) => {
              setConfig(c);
              setPhase("interview");
            }}
          />
        )}
        {phase === "interview" && config && (
          <InterviewScreen
            config={config}
            onCancel={() => setPhase("setup")}
            onFinish={(t) => {
              setTurns(t);
              setPhase("feedback");
            }}
          />
        )}
        {phase === "feedback" && config && (
          <FeedbackScreen config={config} turns={turns} onRestart={() => setPhase("setup")} />
        )}
      </main>
    </div>
  );
}
