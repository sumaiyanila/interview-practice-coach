import { NextResponse } from "next/server";
import { buildInterviewerInstructions } from "@/lib/prompts";
import { parseConfig } from "@/lib/validate";

// Mints a short-lived client secret so the browser can talk to the Realtime API
// directly over WebRTC without ever seeing your real API key.
export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENAI_API_KEY is missing. Add it to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  const config = parseConfig(await req.json().catch(() => null));
  if (!config) {
    return NextResponse.json({ error: "Those interview settings aren't valid." }, { status: 400 });
  }

  const res = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      session: {
        type: "realtime",
        model: process.env.REALTIME_MODEL ?? "gpt-realtime",
        instructions: buildInterviewerInstructions(config),
        audio: {
          input: {
            transcription: { model: "gpt-4o-mini-transcribe", language: "en" },
            // Low eagerness gives candidates room to pause and think mid-answer.
            turn_detection: { type: "semantic_vad", eagerness: "low" },
            noise_reduction: { type: "near_field" },
          },
          output: { voice: process.env.REALTIME_VOICE ?? "marin" },
        },
      },
    }),
  });

  if (!res.ok) {
    console.error("client_secrets failed:", res.status, await res.text());
    return NextResponse.json(
      { error: "OpenAI rejected the session request. Check your API key and Realtime API access." },
      { status: 502 },
    );
  }

  const data = await res.json();
  const token: string | undefined = data.value ?? data.client_secret?.value;
  if (!token) {
    return NextResponse.json({ error: "OpenAI returned an unexpected response." }, { status: 502 });
  }

  return NextResponse.json({ token });
}
