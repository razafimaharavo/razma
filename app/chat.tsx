"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MessagesSquare,
  Volume2,
  VolumeX,
  Square,
  RotateCcw,
  Mic,
  Send,
  X,
  ArrowUpRight,
  AudioLines,
  LoaderCircle,
} from "lucide-react";
import { type Lang, type Copy, answers } from "../content";
import { useVoice } from "./use-voice";
type Turn = { q: string; a: string; fallback?: boolean; context: number[] };

export function Chat({ lang, d }: { lang: Lang; d: Copy }) {
  const [open, toggle] = useState(false);
  const [log, update] = useState<Turn[]>([]);
  const [question, write] = useState("");
  const [busy, wait] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const labels = d.voice;
  const [dictated, review] = useState(false);
  const transcript = useCallback((text: string) => {
    write(text);
    review(true);
    input.current?.focus();
  }, []);
  const voice = useVoice(lang, labels, transcript);
  const mic = voice.mode === "waiting" || voice.mode === "listening";
  const reading = voice.mode === "speaking";
  const last = log.at(-1);
  const state = mic
    ? voice.mode === "waiting"
      ? 21
      : 1
    : reading
      ? 4
      : busy
        ? 2
        : last?.a
          ? 3
          : 0;
  const extra = voice.notice || (dictated ? labels[18] : "");
  useEffect(() => {
    if (open && matchMedia("(pointer:fine)").matches) input.current?.focus();
  }, [open]);
  useEffect(() => {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [log, open, busy]);
  useEffect(() => () => pending.current?.abort(), []);
  function interrupt() {
    pending.current?.abort();
    pending.current = null;
    wait(false);
    voice.stop();
    voice.setNotice("");
  }
  function close() {
    interrupt();
    update((prev) => prev.filter((t) => t.a));
    toggle(false);
    launcher.current?.focus();
  }
  function reset() {
    interrupt();
    update([]);
    write("");
    review(false);
    input.current?.focus();
  }
  async function ask(value: string) {
    const q = value.trim();
    if (!q || q.length > 500 || pending.current || mic) return;
    voice.stopSpeaking();
    voice.setNotice("");
    review(false);
    const request = new AbortController();
    pending.current = request;
    const previous = log.slice(-9);
    const turn = { q, a: "", context: [] };
    update([...previous, turn]);
    write("");
    wait(true);
    let reply: Turn = { q, a: labels[20], context: [] };
    const timer = window.setTimeout(() => request.abort(), 12000);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, q, context: last?.context || [] }),
        signal: request.signal,
      });
      if (response.status === 429) reply.a = d.chat[5];
      else if (response.ok) {
        const result = await response.json();
        const kb = answers(d);
        const text = result.answer;
        if (
          typeof text === "string" &&
          (text === d.unknown ||
            (text.split("\n\n").length <= 2 &&
              text
                .split("\n\n")
                .every(
                  (part) => kb.includes(part) || d.advice.includes(part),
                ))) &&
          Array.isArray(result.context) &&
          result.context.length <= 3 &&
          result.context.every(
            (n: unknown) =>
              typeof n === "number" &&
              Number.isInteger(n) &&
              n >= 0 &&
              n < kb.length,
          )
        ) {
          reply = {
            q,
            a: text,
            context: result.context,
            fallback: result.fallback === true,
          };
        }
      }
    } catch {
      /* Network errors use the localised contact prompt. */
    } finally {
      clearTimeout(timer);
    }
    if (pending.current !== request) return;
    pending.current = null;
    wait(false);
    update([...previous, reply]);
    voice.speak(reply.a);
  }
  const latest = last?.a || d.greeting;
  const primary = last?.context[0];
  const suggestions = !last
    ? d.questions.slice(0, 3)
    : primary === 2 || primary === 3
      ? [labels[24], d.questions[1]]
      : primary === 10 || primary === 11
        ? [d.questions[2], d.questions[0]]
        : [];
  return (
    <aside
      className="assistant"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close();
      }}
    >
      <button
        ref={launcher}
        className="launch"
        aria-expanded={open}
        aria-label={d.chat[0]}
        onClick={() => (open ? close() : toggle(true))}
      >
        {open ? <X /> : <MessagesSquare />}
      </button>
      {open && (
        <div
          className="panel"
          role="dialog"
          aria-label={d.chat[0]}
          data-phase={state}
        >
          <div className="chat-head">
            <div className="chat-brand">
              <AudioLines />
            </div>
            <div className="chat-title">
              <strong>{d.chat[0]}</strong>
              <span role="status">
                {busy ? <LoaderCircle className="animate-spin" /> : <i />}
                {labels[state]}
              </span>
            </div>
            <button
              className="sound"
              aria-pressed={voice.sound}
              title={labels[voice.sound ? 6 : 5]}
              aria-label={labels[voice.sound ? 6 : 5]}
              disabled={mic || busy}
              onClick={() => voice.toggleSound(latest)}
            >
              {voice.sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="reset"
              title={labels[10]}
              aria-label={labels[10]}
              onClick={reset}
            >
              <RotateCcw />
            </button>
            <button aria-label={d.chat[3]} onClick={close}>
              <X />
            </button>
          </div>
          <div className="chat-scroll" ref={feed}>
            <div role="log" aria-live="polite">
              <p className="answer">{d.greeting}</p>
              {log.map(({ q, a, fallback }, i) => (
                <div key={i}>
                  <p className="question" dir="auto">
                    {q}
                  </p>
                  {a ? (
                    <p className="answer">
                      {fallback && <small>{d.chat[6]}</small>}
                      {a}
                    </p>
                  ) : (
                    <div className="thinking" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </div>
                  )}
                </div>
              ))}
            </div>
            {!busy && suggestions.length > 0 && (
              <div className="suggestions">
                {suggestions.map((q) => (
                  <button key={q} disabled={mic} onClick={() => ask(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="chat-actions">
            <a href={"/" + lang + "/contact/"}>
              {d.cta}
              <ArrowUpRight />
            </a>
            {reading ? (
              <button
                className="end-speech"
                aria-label={labels[7]}
                onClick={voice.stopSpeaking}
              >
                <Square />
                {labels[7]}
              </button>
            ) : (
              voice.sound &&
              !busy &&
              !mic && (
                <button
                  aria-label={labels[23]}
                  onClick={() => voice.speak(latest)}
                >
                  <Volume2 />
                  {labels[23]}
                </button>
              )
            )}
          </div>
          {extra && (
            <small className="chat-info" role="alert">
              {extra}
            </small>
          )}
          <div className="composer">
            <button
              className="mic"
              aria-label={labels[mic ? 9 : 8]}
              title={labels[mic ? 9 : 8]}
              aria-pressed={mic}
              disabled={busy || reading}
              onClick={voice.startMic}
            >
              {mic ? <Square /> : <Mic />}
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(question);
              }}
            >
              <input
                ref={input}
                dir="auto"
                autoComplete="off"
                value={question}
                disabled={mic}
                onChange={(e) => {
                  write(e.target.value);
                  review(false);
                  voice.setNotice("");
                }}
                required
                maxLength={500}
                aria-label={d.chat[1]}
                placeholder={d.chat[1]}
              />
              <button
                disabled={busy || mic || !question.trim()}
                aria-label={d.chat[2]}
              >
                <Send />
              </button>
            </form>
          </div>
          <small className="chat-disclosure">
            {d.chat[4]} {labels[25]}
          </small>
        </div>
      )}
    </aside>
  );
}
