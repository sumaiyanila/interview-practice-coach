import { NextResponse } from "next/server";
import { feedbackSchema } from "@/lib/feedback-schema";
import { buildFeedbackInstructions } from "@/lib/prompts";
import { parseConfig, parseTurns } from "@/lib/validate";
import type { SessionFeedback } from "@/lib/types";

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "OPENAI_API_KEY is missing." }, { status: 500 });
  }

  const body = await req.json().catch(() => null);
  const config = parseConfig(body?.config);
  const turns = parseTurns(body?.turns);
  if (!config || !turns) {
    return NextResponse.json({ error: "That request wasn't valid." }, { status: 400 });
  }

  const spoken = turns.filter((t) => t.text.trim().length > 0);
  if (!spoken.some((t) => t.speaker === "candidate")) {
    return NextResponse.json(
      { error: "There weren't any answers to review. Run a longer session and try again." },
      { status: 422 },
    );
  }

  const transcript = spoken
    .map((t) => `${t.speaker === "interviewer" ? "Interviewer" : "Candidate"}: ${t.text.trim()}`)
    .join("\n\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.FEEDBACK_MODEL ?? "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        { role: "system", content: buildFeedbackInstructions(config) },
        { role: "user", content: transcript },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "interview_feedback", strict: true, schema: feedbackSchema },
      },
    }),
  });

  if (!res.ok) {
    console.error("feedback failed:", res.status, await res.text());
    return NextResponse.json({ error: "Couldn't generate feedback just now. Try again." }, { status: 502 });
  }

  try {
    const data = await res.json();
    const feedback: SessionFeedback = JSON.parse(data.choices[0].message.content);
    return NextResponse.json(feedback);
  } catch {
    return NextResponse.json({ error: "The feedback came back in an unexpected format. Try again." }, { status: 502 });
  }
}
