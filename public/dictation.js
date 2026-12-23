// Isolated same-origin window. Only a click here can start recognition.
const owner = window.opener;
const originURL = location.origin;
const startButton = document.querySelector("#start");
const cancelButton = document.querySelector("#cancel");
const state = document.querySelector("[role=status]");
let recognition;
let finished = false;
let timer;
function notify(type, extra = {}) {
  if (owner && !owner.closed) owner.postMessage({ type, ...extra }, originURL);
}
function finish(extra = {}) {
  if (finished) return;
  finished = true;
  clearTimeout(timer);
  try {
    recognition?.abort();
  } catch {}
  notify("dictation-result", extra);
  window.close();
}
window.addEventListener("pagehide", () => finish());
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") finish();
});
window.addEventListener("message", (e) => {
  if (
    !owner ||
    e.origin !== originURL ||
    e.source !== owner ||
    e.data?.type !== "dictation-config" ||
    !startButton.hidden
  )
    return;
  const { locale, labels, rtl, dark } = e.data;
  document.documentElement.lang = locale;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.documentElement.toggleAttribute("data-dark", dark);
  document.querySelector("h1").textContent = labels[8];
  document.querySelector("#notice").textContent = labels[11];
  startButton.textContent = labels[12];
  cancelButton.textContent = labels[13];
  startButton.hidden = cancelButton.hidden = false;
  cancelButton.onclick = () => finish();
  startButton.focus();
  startButton.onclick = () => {
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        finish();
      }
      return;
    }
    try {
      const Engine = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Engine) return finish({ error: 15 });
      const r = new Engine();
      recognition = r;
      r.lang = locale;
      r.interimResults = false;
      r.continuous = false;
      r.maxAlternatives = 1;
      r.onstart = () => {
        if (finished) return;
        document.documentElement.setAttribute("data-active", "");
        startButton.textContent = labels[9];
        state.textContent = labels[1];
        notify("dictation-listening");
      };
      r.onresult = (event) => {
        const text = event.results[0]?.[0]?.transcript?.trim();
        if (!text) return finish({ error: 17 });
        if (text.length > 500) return finish({ error: 22 });
        finish({ text });
      };
      r.onerror = ({ error }) =>
        finish({
          error: ["not-allowed", "service-not-allowed"].includes(error)
            ? 14
            : error === "no-speech"
              ? 17
              : 15,
        });
      r.onend = () => finish({ error: 17 });
      startButton.textContent = labels[9];
      timer = setTimeout(() => finish({ error: 17 }), 30000);
      r.start();
    } catch (err) {
      finish({ error: err.name === "NotAllowedError" ? 14 : 15 });
    }
  };
});
if (owner) {
  notify("dictation-ready");
  const watch = setInterval(() => {
    if (owner.closed || finished) {
      clearInterval(watch);
      finish();
    }
  }, 500);
} else document.querySelector("main").replaceChildren("RAZMA");
