"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "../content";

const locales = { fr: "fr-FR", en: "en-US", mg: "mg-MG", "ar-AE": "ar-AE" };
function chooseVoice(locale: string) {
  const base = locale.split("-")[0];
  const rank = (v: SpeechSynthesisVoice) => {
    const tag = v.lang.replaceAll("_", "-").toLowerCase();
    if (tag.split("-")[0] !== base) return -1;
    return (
      Number(tag === locale.toLowerCase()) * 8 +
      Number(/natural|neural|premium|enhanced/i.test(v.name)) * 4 +
      Number(!!v.localService) * 2 +
      Number(!!v.default)
    );
  };
  return window.speechSynthesis
    ?.getVoices()
    .filter((v) => rank(v) >= 0)
    .sort((a, b) => rank(b) - rank(a))[0];
}

export function useVoice(
  lang: Lang,
  labels: string[],
  onTranscript: (text: string) => void,
) {
  const locale = locales[lang];
  const [sound, enable] = useState(false);
  const [mode, setMode] = useState<
    "idle" | "waiting" | "listening" | "speaking"
  >("idle");
  const [notice, setNotice] = useState("");
  const speaker = useRef<SpeechSynthesisUtterance | null>(null);
  const child = useRef<Window | null>(null);
  const timeout = useRef<number | undefined>(undefined);
  const poll = useRef<number | undefined>(undefined);
  const muted = useRef(true);
  const stopSpeaking = useCallback(() => {
    clearTimeout(timeout.current);
    if (!speaker.current) return;
    speaker.current = null;
    window.speechSynthesis?.cancel();
    setMode("idle");
  }, []);
  const stopMic = useCallback(() => {
    clearInterval(poll.current);
    const popup = child.current;
    child.current = null;
    if (popup) {
      popup.close();
      setMode("idle");
    }
  }, []);
  const stop = useCallback(() => {
    stopMic();
    stopSpeaking();
  }, [stopMic, stopSpeaking]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      const popup = child.current;
      if (!popup || event.source !== popup || event.origin !== location.origin)
        return;
      const data = event.data;
      if (data?.type === "dictation-ready") {
        const root = document.documentElement;
        popup.postMessage(
          {
            type: "dictation-config",
            locale,
            rtl: lang === "ar-AE",
            labels,
            dark: getComputedStyle(root).colorScheme === "dark",
          },
          location.origin,
        );
      } else if (data?.type === "dictation-listening") setMode("listening");
      else if (data?.type === "dictation-result") {
        stopMic();
        if (
          typeof data.text === "string" &&
          data.text.trim() &&
          data.text.length <= 500
        )
          onTranscript(data.text);
        else if ([14, 15, 17, 22].includes(data.error))
          setNotice(labels[data.error]);
      }
    };
    window.addEventListener("message", receive);
    window.addEventListener("pagehide", stop);
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("pagehide", stop);
    };
  }, [lang, labels, locale, onTranscript, stopMic, stop]);
  useEffect(() => {
    try {
      window.speechSynthesis?.getVoices();
    } catch {
      /* Text remains usable. */
    }
    return stop;
  }, [stop]);
  function startMic() {
    if (child.current) {
      stopMic();
      return;
    }
    if (speaker.current || window.speechSynthesis?.speaking) return;
    if (
      !window.isSecureContext ||
      !("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
    ) {
      setNotice(labels[15]);
      return;
    }
    const popup = window.open(
      "/dictation.html",
      "_blank",
      "popup,width=420,height=500",
    );
    if (!popup) {
      setNotice(labels[19]);
      return;
    }
    child.current = popup;
    setMode("waiting");
    setNotice("");
    const start = Date.now();
    poll.current = window.setInterval(() => {
      if (child.current !== popup) return;
      if (popup.closed || Date.now() - start > 90000) stopMic();
    }, 600);
  }
  function speak(text: string) {
    if (child.current || muted.current || !text) return;
    stopSpeaking();
    function unavailable() {
      stopSpeaking();
      enable(false);
      muted.current = true;
      setNotice(labels[16]);
    }
    try {
      const voice = chooseVoice(locale);
      if (!voice || !window.SpeechSynthesisUtterance) return unavailable();
      const speech = new SpeechSynthesisUtterance(text);
      speech.lang = voice.lang;
      speech.voice = voice;
      speech.rate = 1;
      speech.onend = () => {
        if (speaker.current === speech) {
          speaker.current = null;
          clearTimeout(timeout.current);
          setMode("idle");
        }
      };
      speech.onerror = () => {
        if (speaker.current === speech) unavailable();
      };
      speaker.current = speech;
      setMode("speaking");
      setNotice("");
      timeout.current = window.setTimeout(() => {
        if (speaker.current === speech) unavailable();
      }, 90000);
      window.speechSynthesis.speak(speech);
    } catch {
      unavailable();
    }
  }
  function toggleSound(text: string) {
    if (child.current) return;
    if (!muted.current) {
      muted.current = true;
      enable(false);
      stopSpeaking();
      return;
    }
    muted.current = false;
    enable(true);
    speak(text);
  }
  return {
    mode,
    notice,
    setNotice,
    sound,
    toggleSound,
    speak,
    startMic,
    stop,
    stopSpeaking,
  };
}
