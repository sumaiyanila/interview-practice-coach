// JSON schema for OpenAI structured outputs (strict mode: every key required).
export const feedbackSchema = {
  type: "object",
  properties: {
    overall: { type: "string" },
    topPriorities: { type: "array", items: { type: "string" } },
    answers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          question: { type: "string" },
          answerSummary: { type: "string" },
          strengths: { type: "array", items: { type: "string" } },
          gaps: { type: "array", items: { type: "string" } },
          betterAnswer: { type: "string" },
        },
        required: ["question", "answerSummary", "strengths", "gaps", "betterAnswer"],
        additionalProperties: false,
      },
    },
  },
  required: ["overall", "topPriorities", "answers"],
  additionalProperties: false,
} as const;
