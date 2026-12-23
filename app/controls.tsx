"use client";
import { useEffect, useState, useRef } from "react";
import {
  Paperclip,
  Pause,
  Play,
  UserRound,
  Mail,
  Building2,
  Globe2,
  Layers,
  Wallet,
  CalendarDays,
  ChevronDown,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Languages,
  Menu,
  Monitor,
  Sun,
  Moon,
  X,
  Send,
} from "lucide-react";
import { type Lang, type Copy, languages, fields } from "../content";
import { acceptFiles, fileFormat } from "../content/attachment";
type Props = { lang: Lang; d: Copy };
const themes = ["system", "light", "dark"];
export function Controls({
  lang,
  d,
  path,
  children,
}: Props & { path: string; children: React.ReactNode }) {
  const [open, toggle] = useState(false);
  const [mode, set] = useState("system");
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      set(document.documentElement.dataset.theme || "system"),
    );
    return () => cancelAnimationFrame(id);
  }, []);
  const Icon = [Monitor, Sun, Moon][themes.indexOf(mode)];
  return (
    <div
      className="controls flex items-center gap-2"
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      <label title={d.chat[9]}>
        <Icon />
        <select
          aria-label={d.chat[9]}
          value={mode}
          onChange={(e) => {
            const v = e.target.value;
            set(v);
            document.documentElement.dataset.theme = v;
            try {
              localStorage.setItem("theme", v);
            } catch {}
          }}
        >
          {themes.map((t, i) => (
            <option key={t} value={t}>
              {d.themes[i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        <Languages />
        {lang.slice(0, 2).toUpperCase()}
        <select
          aria-label={d.chat[8]}
          value={lang}
          onChange={(e) => {
            const destination = new URL(
              "/" + e.target.value + "/" + path,
              window.location.origin,
            );
            window.location.assign(destination.toString());
          }}
        >
          {languages.map((l, i) => (
            <option key={l} value={l}>
              {["Français", "English", "Malagasy", "العربية"][i]}
            </option>
          ))}
        </select>
      </label>
      <button
        className="hamburger"
        aria-label={d.chat[7]}
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      {open && <nav className="drawer">{children}</nav>}
    </div>
  );
}
async function post(route: string, data: object) {
  const res = await fetch("/api/" + route, {
    method: "POST",
    headers:
      data instanceof FormData
        ? undefined
        : { "Content-Type": "application/json" },
    body: data instanceof FormData ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
export function TechCarousel({
  title,
  labels,
  children,
}: {
  title: string;
  labels: string[];
  children: React.ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <section className="tech" aria-label={title}>
      <div className="tech-heading">
        <p>{title}</p>
        <button
          type="button"
          aria-label={labels[Number(paused)]}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
      <div className="tech-window" dir="ltr">
        <div
          className="tech-track"
          style={{ animationPlayState: paused ? "paused" : "running" }}
        >
          <ul>{children}</ul>
          <ul aria-hidden="true">{children}</ul>
        </div>
      </div>
    </section>
  );
}

const fieldIcons = [
  UserRound,
  Mail,
  Building2,
  Globe2,
  Layers,
  Wallet,
  CalendarDays,
];
export function Contact({ d, lang }: Props) {
  const [status, set] = useState(-1);
  const [invalid, mark] = useState(false);
  const [attachment, selectFile] = useState<File | null>(null);
  const [fileError, showFileError] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  function changeFile(file: File | null) {
    selectFile(file);
    showFileError(!!file && !fileFormat(file));
    set(-1);
    if (picker.current) picker.current.value = "";
  }
  const [length, setLength] = useState(0);
  return (
    <form
      className={"contact " + (invalid ? "invalid" : "")}
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (status === 1) return;
        if (fileError) {
          picker.current?.focus();
          return;
        }
        if (!form.checkValidity()) {
          mark(true);
          set(4);
          form.querySelector<HTMLElement>(":invalid")?.focus();
          return;
        }
        set(1);
        try {
          const data = new FormData(form);
          data.set("lang", lang);
          if (attachment) data.set("attachment", attachment);
          const result = await post(
            "contact",
            attachment ? data : Object.fromEntries(data),
          );
          if (!result.sent) throw Error();
          set(result.ack ? 2 : 7);
          form.reset();
          selectFile(null);
          setLength(0);
          mark(false);
        } catch (err) {
          if (
            err instanceof Error &&
            ["413", "422"].includes(err.message) &&
            attachment
          ) {
            showFileError(true);
            set(-1);
            picker.current?.focus();
          } else if (err instanceof Error && err.message === "429") set(8);
          else set(err instanceof Error && err.message === "400" ? 4 : 3);
        }
      }}
    >
      {[0, 1].map((group) => (
        <fieldset key={group} disabled={status === 1}>
          <legend>
            <span aria-hidden="true">0{group + 1}</span>
            {d.enquiry[group]}
          </legend>
          {!group && (
            <small className="required">
              <b>*</b> {d.form[6]}
            </small>
          )}
          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {fields.slice(group * 4, group * 4 + 4).map((field, index) => {
              const i = index + group * 4;
              const required = [0, 1, 4, 7].includes(i);
              const Icon = fieldIcons[i];
              return (
                <label
                  key={field}
                  className={i === 7 || i === 4 ? "col-span-full" : ""}
                >
                  {d.labels[i]}
                  {required && <b> *</b>}
                  {i === 7 ? (
                    <>
                      <textarea
                        name={field}
                        required
                        rows={4}
                        minLength={10}
                        maxLength={3000}
                        placeholder={d.enquiry[3]}
                        onChange={(e) => setLength(e.target.value.length)}
                        aria-describedby="length-hint"
                      />
                      <small
                        id="length-hint"
                        className="flex justify-between gap-2"
                      >
                        <span>{d.enquiry[4]}</span>
                        <span dir="ltr">{length} / 3000</span>
                      </small>
                    </>
                  ) : (
                    <span className="field-box">
                      <Icon aria-hidden="true" />
                      {i === 4 ? (
                        <>
                          <select name={field} required defaultValue="">
                            <option value="" disabled>
                              {d.enquiry[2]}
                            </option>
                            {[...d.titles, d.form[5]].map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                          <ChevronDown aria-hidden="true" />
                        </>
                      ) : (
                        <input
                          type={i === 1 ? "email" : "text"}
                          name={field}
                          autoComplete={
                            ["name", "email", "organization", "country-name"][i]
                          }
                          minLength={i === 0 ? 2 : undefined}
                          maxLength={i === 1 ? 254 : 120}
                          required={required}
                        />
                      )}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
          {group === 1 && (
            <div className="upload">
              <div className="upload-row">
                <label className="file-picker">
                  <Paperclip aria-hidden="true" />
                  {d.upload[0]}
                  <input
                    type="file"
                    ref={picker}
                    accept={acceptFiles}
                    aria-describedby="file-guide"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) changeFile(file);
                    }}
                  />
                </label>
                <small id="file-guide">{d.upload[1]}</small>
              </div>
              {attachment && (
                <div className="chosen-file" aria-live="polite">
                  <bdi>{attachment.name}</bdi>
                  <button
                    type="button"
                    aria-label={d.upload[2]}
                    onClick={() => {
                      changeFile(null);
                      picker.current?.focus();
                    }}
                  >
                    <X />
                  </button>
                </div>
              )}
              {fileError && <p role="alert">{d.upload[3]}</p>}
            </div>
          )}
        </fieldset>
      ))}
      <input name="website" hidden tabIndex={-1} autoComplete="off" />
      <label className="consent">
        <input type="checkbox" required name="consent" />
        <span>
          {d.consent} <a href={"/" + lang + "/privacy/"}>{d.nav[7]}</a>
        </span>
      </label>
      <button
        className="btn"
        type="submit"
        disabled={status === 1 || fileError}
      >
        {d.form[status === 1 ? 1 : 0]}{" "}
        {status === 1 ? <LoaderCircle className="animate-spin" /> : <Send />}
      </button>
      <div role="status" className={status === 2 ? "success" : "notice"}>
        {status > 1 && (
          <>
            {status === 2 ? <CheckCircle2 /> : <CircleAlert />}
            {status === 8 ? d.chat[5] : d.form[status]}
          </>
        )}
      </div>
    </form>
  );
}
