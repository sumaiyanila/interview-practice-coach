export type InterviewType = "technical" | "behavioural" | "mixed";
export type Difficulty = "friendly" | "standard" | "tough";

export interface InterviewConfig {
  role: string;
  type: InterviewType;
  difficulty: Difficulty;
  /** Number of main questions (follow-ups are extra). */
  questions: number;
}

export interface TranscriptTurn {
  id: string;
  speaker: "interviewer" | "candidate";
  text: string;
  /** false while the text is still streaming in or being transcribed */
  final: boolean;
}

export interface AnswerFeedback {
  question: string;
  answerSummary: string;
  strengths: string[];
  gaps: string[];
  betterAnswer: string;
}

export interface SessionFeedback {
  overall: string;
  topPriorities: string[];
  answers: AnswerFeedback[];
}
