# Interview Practice Coach

A voice-based AI interview coach. Pick a role, answer questions out loud to an AI interviewer, then get feedback on every answer: what went well, what was missing, and a stronger version.

![Interview Practice Coach screenshot](docs/screenshot.png)

> Replace `docs/screenshot.png` with a screenshot or demo GIF of your own (create the `docs` folder and drop the image in).

## Features

- **Real-time voice conversation** over WebRTC using the OpenAI Realtime API. Speak naturally, interrupt, and pause to think.
- **Interview setup**: choose the role, the type (technical, behavioural or mixed), the difficulty and the number of questions.
- **Interviewer persona**: asks one question at a time, follows up on vague answers, and stays in character.
- **Live transcript** of both sides of the conversation, plus a live microphone level.
- **End-of-session feedback**: a summary, top priorities, and per-answer strengths, gaps and a suggested better answer.

## Tech stack

Next.js (App Router), React, TypeScript, WebRTC, OpenAI Realtime API, OpenAI structured outputs for feedback.

## How it works

```
Browser ──(1) POST /api/session──────────▶ Next.js route ──▶ OpenAI: create short-lived client secret
Browser ◀─(2) ephemeral token────────────

Browser ──(3) WebRTC offer + token───────▶ OpenAI Realtime API
Browser ◀═(4) audio both ways + events═══▶   (data channel carries transcript events)

Browser ──(5) POST /api/feedback(transcript)▶ Next.js route ──▶ OpenAI: structured JSON feedback
```

Your real API key never leaves the server. The browser only receives a short-lived token that is valid for starting one session.

## Getting started

Requirements: Node.js 18.18+ and an OpenAI API key with access to the Realtime API.

```bash
npm install
cp .env.example .env.local   # then add your OPENAI_API_KEY
npm run dev
```

Open http://localhost:3000 in Chrome, Edge, Safari or Firefox and allow microphone access. Use headphones to stop the interviewer's voice feeding back into your microphone.

### Environment variables

| Name | Required | Default | Purpose |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | yes | | Server-side key used to mint session tokens and generate feedback |
| `REALTIME_MODEL` | no | `gpt-realtime` | Voice model for the interview |
| `REALTIME_VOICE` | no | `marin` | Interviewer voice |
| `FEEDBACK_MODEL` | no | `gpt-4o-mini` | Model that writes the feedback |

## Project structure

```
app/
  api/session/route.ts    mints the Realtime client secret + sets the interviewer prompt
  api/feedback/route.ts   turns the transcript into structured feedback
  page.tsx                setup → interview → feedback flow
components/               SetupScreen, InterviewScreen, Transcript, FeedbackScreen
hooks/use-realtime-interview.ts   WebRTC, microphone, transcript events, mic level
lib/prompts.ts            interviewer persona and feedback instructions
lib/feedback-schema.ts    JSON schema for structured feedback
lib/validate.ts           request validation
```

## Privacy and cost

- Audio is streamed to OpenAI while a session is live. Nothing is stored by this app: transcripts live in browser memory and disappear on refresh.
- Realtime voice sessions are billed by OpenAI per minute of audio, so end sessions when you finish.

## Roadmap

- [ ] Session history saved locally
- [ ] Score per answer
- [ ] CV upload so questions match your experience
- [ ] Animated avatar
- [ ] Study buddy mode built on the same voice layer

## Why I built it

Graduate interviews are mostly spoken, but most practice tools are text-only. I wanted somewhere to rehearse answering out loud and get specific feedback on each answer, so I built this to do exactly that.

## Licence

MIT. See [LICENSE](LICENSE).

## Author

Built by [Sumaiya Akter](https://github.com/sumaiyanila).
