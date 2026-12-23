try {
  const root = document.documentElement;
  localStorage.setItem("language", root.lang);
  const theme = localStorage.getItem("theme");
  if (theme === "dark" || theme === "light") root.dataset.theme = theme;
} catch {}
