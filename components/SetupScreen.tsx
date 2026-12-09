"use client";

import { useState } from "react";
import type { Difficulty, InterviewConfig, InterviewType } from "@/lib/types";

const ROLE_SUGGESTIONS = [
  "Graduate software engineer",
  "Frontend developer",
  "Backend developer",
  "Full-stack developer",
  "Data analyst",
  "QA / test engineer",
];

const TYPES: { value: InterviewType; label: string; hint: string }[] = [
  { value: "technical", label: "Technical", hint: "Fundamentals and how you think through problems" },
  { value: "behavioural", label: "Behavioural", hint: "Past experience, teamwork and setbacks" },
  { value: "mixed", label: "Mixed", hint: "A bit of both, like most graduate interviews" },
];

const DIFFICULTIES: { value: Difficulty; label: string; hint: string }[] = [
  { value: "friendly", label: "Friendly", hint: "Encouraging, time to think" },
  { value: "standard", label: "Standard", hint: "Professional and neutral" },
  { value: "tough", label: "Tough", hint: "Probing, expects detail" },
];

export function SetupScreen({ onStart }: { onStart: (config: InterviewConfig) => void }) {
  const [role, setRole] = useState("Graduate software engineer");
  const [type, setType] = useState<InterviewType>("mixed");
  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [questions, setQuestions] = useState(5);

  const canStart = role.trim().length > 0;

  return (
    <section className="setup" aria-labelledby="setup-title">
      <h1 id="setup-title">Rehearse the interview out loud.</h1>
      <p className="lede">
        Sam, an AI interviewer, asks you questions by voice and listens to your answers. When you
        finish, you get feedback on every answer.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (canStart) onStart({ role: role.trim(), type, difficulty, questions });
        }}
      >
        <div className="field">
          <label htmlFor="role">Role you're interviewing for</label>
          <input
            id="role"
            list="role-suggestions"
            value={role}
            maxLength={80}
            onChange={(e) => setRole(e.target.value)}
            autoComplete="off"
          />
          <datalist id="role-suggestions">
            {ROLE_SUGGESTIONS.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </div>

        <fieldset className="field">
          <legend>Interview type</legend>
          <div className="segmented">
            {TYPES.map((t) => (
              <label key={t.value} className="seg">
                <input
                  type="radio"
                  name="type"
                  value={t.value}
                  checked={type === t.value}
                  onChange={() => setType(t.value)}
                />
                <span>
                  <strong>{t.label}</strong>
                  <small>{t.hint}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field">
          <legend>Difficulty</legend>
          <div className="segmented">
            {DIFFICULTIES.map((d) => (
              <label key={d.value} className="seg">
                <input
                  type="radio"
                  name="difficulty"
                  value={d.value}
                  checked={difficulty === d.value}
                  onChange={() => setDifficulty(d.value)}
                />
                <span>
                  <strong>{d.label}</strong>
                  <small>{d.hint}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="field">
          <label htmlFor="questions">Number of questions</label>
          <select
            id="questions"
            value={questions}
            onChange={(e) => setQuestions(Number(e.target.value))}
          >
            {[3, 5, 7].map((n) => (
              <option key={n} value={n}>
                {n} questions (about {n * 3}–{n * 4} minutes)
              </option>
            ))}
          </select>
        </div>

        <div className="actions">
          <button type="submit" className="btn primary" disabled={!canStart}>
            Start interview
          </button>
          <p className="note">Your browser will ask for microphone access.</p>
        </div>
      </form>
    </section>
  );
}
