import type { InterviewConfig, TranscriptTurn } from "./types";

const TYPES = ["technical", "behavioural", "mixed"] as const;
const DIFFICULTIES = ["friendly", "standard", "tough"] as const;

export function parseConfig(input: unknown): InterviewConfig | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;

  const role =
    typeof o.role === "string" ? o.role.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const type = TYPES.find((t) => t === o.type);
  const difficulty = DIFFICULTIES.find((d) => d === o.difficulty);
  const questions = Number(o.questions);

  if (!role || !type || !difficulty) return null;
  if (!Number.isInteger(questions) || questions < 3 || questions > 8) return null;

  return { role, type, difficulty, questions };
}

export function parseTurns(input: unknown): TranscriptTurn[] | null {
  if (!Array.isArray(input) || input.length > 300) return null;
  const turns: TranscriptTurn[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const t = raw as Record<string, unknown>;
    if (typeof t.id !== "string" || typeof t.text !== "string") return null;
    if (t.speaker !== "interviewer" && t.speaker !== "candidate") return null;
    turns.push({
      id: t.id.slice(0, 100),
      speaker: t.speaker,
      text: t.text.slice(0, 4000),
      final: t.final === true,
    });
  }
  return turns;
}
