"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { InterviewConfig, TranscriptTurn } from "@/lib/types";

export type ConnectionState = "idle" | "connecting" | "live" | "ended" | "error";

type RealtimeEvent = { type: string; [key: string]: unknown };

const REALTIME_CALLS_URL = "https://api.openai.com/v1/realtime/calls";

function friendlyError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "SecurityError") {
      return "Microphone access was blocked. Allow it in your browser's address bar, then start again.";
    }
    if (err.name === "NotFoundError") {
      return "No microphone was found. Plug one in or check your system settings, then start again.";
    }
  }
  return err instanceof Error ? err.message : "Something went wrong starting the interview.";
}

/**
 * Owns the whole voice session: microphone, WebRTC connection to the OpenAI
 * Realtime API, the live transcript, and a simple mic level for the UI.
 */
export function useRealtimeInterview() {
  const [state, setState] = useState<ConnectionState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [interviewerSpeaking, setInterviewerSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [level, setLevel] = useState(0);

  // Each start()/stop() bumps this so late async steps from an older run bail out.
  const runRef = useRef(0);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const turnsRef = useRef<TranscriptTurn[]>([]);
  const mutedRef = useRef(false);

  const upsertTurn = useCallback(
    (id: string, speaker: TranscriptTurn["speaker"], patch: Partial<TranscriptTurn>) => {
      const list = turnsRef.current;
      const i = list.findIndex((t) => t.id === id);
      const next =
        i === -1
          ? [...list, { id, speaker, text: "", final: false, ...patch }]
          : list.map((t, idx) => (idx === i ? { ...t, ...patch } : t));
      turnsRef.current = next;
      setTurns(next);
    },
    [],
  );

  const appendText = useCallback(
    (id: string, speaker: TranscriptTurn["speaker"], delta: string) => {
      const current = turnsRef.current.find((t) => t.id === id)?.text ?? "";
      upsertTurn(id, speaker, { text: current + delta });
    },
    [upsertTurn],
  );

  const handleEvent = useCallback(
    (event: RealtimeEvent) => {
      switch (event.type) {
        // A user item appears as soon as speech is committed, which keeps the
        // transcript in the right order even if transcription finishes late.
        case "conversation.item.added":
        case "conversation.item.created": {
          const item = event.item as { id?: string; role?: string } | undefined;
          if (item?.id && item.role === "user") upsertTurn(item.id, "candidate", {});
          break;
        }
        case "conversation.item.input_audio_transcription.completed":
          upsertTurn(String(event.item_id), "candidate", {
            text: String(event.transcript ?? "").trim(),
            final: true,
          });
          break;
        // GA event names first, then the older preview names.
        case "response.output_audio_transcript.delta":
        case "response.audio_transcript.delta":
          appendText(String(event.item_id), "interviewer", String(event.delta ?? ""));
          break;
        case "response.output_audio_transcript.done":
        case "response.audio_transcript.done":
          upsertTurn(String(event.item_id), "interviewer", {
            text: String(event.transcript ?? ""),
            final: true,
          });
          break;
        case "output_audio_buffer.started":
          setInterviewerSpeaking(true);
          break;
        case "output_audio_buffer.stopped":
        case "output_audio_buffer.cleared":
          setInterviewerSpeaking(false);
          break;
        case "error": {
          const message = (event.error as { message?: string } | undefined)?.message;
          setError(message ?? "The voice session reported an error.");
          break;
        }
      }
    },
    [appendText, upsertTurn],
  );

  const teardown = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioCtxRef.current?.close().catch(() => {});
    audioCtxRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    if (audioRef.current) audioRef.current.srcObject = null;
    audioRef.current = null;
    setLevel(0);
    setInterviewerSpeaking(false);
  }, []);

  const startLevelMeter = useCallback((stream: MediaStream) => {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    audioCtxRef.current = ctx;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let last = 0;

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const x = (data[i] - 128) / 128;
        sum += x * x;
      }
      const rms = Math.sqrt(sum / data.length);
      // Quantise so React only re-renders when the level visibly changes.
      const q = Math.min(1, Math.round(rms * 6 * 20) / 20);
      if (q !== last) {
        last = q;
        setLevel(q);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const start = useCallback(
    async (config: InterviewConfig) => {
      const runId = ++runRef.current;
      const stale = () => runId !== runRef.current;

      teardown();
      turnsRef.current = [];
      mutedRef.current = false;
      setTurns([]);
      setMuted(false);
      setError(null);
      setState("connecting");

      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "This browser can't access a microphone. Try a recent version of Chrome, Edge, Safari or Firefox.",
          );
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (stale()) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        startLevelMeter(stream);

        const res = await fetch("/api/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(config),
        });
        if (stale()) return;
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? "Couldn't start the interview session.");
        }
        const { token } = (await res.json()) as { token: string };
        if (stale()) return;

        const pc = new RTCPeerConnection();
        pcRef.current = pc;

        const audioEl = document.createElement("audio");
        audioEl.autoplay = true;
        audioRef.current = audioEl;
        pc.ontrack = (e) => {
          audioEl.srcObject = e.streams[0];
        };

        stream.getTracks().forEach((track) => pc.addTrack(track, stream));

        const dc = pc.createDataChannel("oai-events");
        dc.onopen = () => {
          if (stale()) return;
          setState("live");
          // Ask the interviewer to speak first.
          dc.send(JSON.stringify({ type: "response.create" }));
        };
        dc.onmessage = (m) => {
          if (stale()) return;
          try {
            handleEvent(JSON.parse(m.data));
          } catch {
            /* ignore malformed events */
          }
        };

        pc.onconnectionstatechange = () => {
          if (stale()) return;
          if (pc.connectionState === "failed") {
            setError("The connection dropped. End the interview and start a new one.");
            setState("error");
          }
        };

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        if (stale()) return;

        const sdpRes = await fetch(REALTIME_CALLS_URL, {
          method: "POST",
          body: offer.sdp,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/sdp",
          },
        });
        if (stale()) return;
        if (!sdpRes.ok) throw new Error("Couldn't connect to the voice service. Please try again.");

        await pc.setRemoteDescription({ type: "answer", sdp: await sdpRes.text() });
      } catch (err) {
        if (stale()) return;
        teardown();
        setError(friendlyError(err));
        setState("error");
      }
    },
    [handleEvent, startLevelMeter, teardown],
  );

  /** Ends the session and returns the transcript as it stands. */
  const stop = useCallback((): TranscriptTurn[] => {
    runRef.current++;
    teardown();
    setState((s) => (s === "error" ? s : "ended"));
    return turnsRef.current;
  }, [teardown]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMuted(next);
  }, []);

  // Make sure the mic is released if the component unmounts mid-session.
  useEffect(() => () => {
    runRef.current++;
    teardown();
  }, [teardown]);

  return { state, error, turns, interviewerSpeaking, muted, level, start, stop, toggleMute };
}
