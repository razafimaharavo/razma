let locale;
try {
  locale = localStorage.getItem("language");
} catch {}
const choices = ["fr", "en", "mg", "ar-AE"];
if (!choices.includes(locale))
  locale =
    choices.find((l) => l.startsWith(navigator.language.split("-")[0])) || "fr";
location.replace("/" + locale + "/" + location.search + location.hash);
