// Gestion partagée du thème clair/sombre et du minuteur Pomodoro
(function () {
  const THEME_KEY = "nsi_portal_theme";
  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);

  window.togglePortalTheme = function (editorInstance) {
    const html = document.documentElement;
    const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
    html.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    if (editorInstance) {
      editorInstance.setOption("theme", next === "dark" ? "dracula" : "default");
    }
  };

  // Minuteur Pomodoro (25 min)
  let secondsLeft = 25 * 60;
  let timerInterval = null;

  function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  window.togglePomodoro = function () {
    const el = document.getElementById("pomodoroDisplay");
    if (!el) return;

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
      el.textContent = `⏸ ${formatTime(secondsLeft)}`;
    } else {
      el.textContent = `⏱ ${formatTime(secondsLeft)}`;
      timerInterval = setInterval(() => {
        if (secondsLeft > 0) {
          secondsLeft--;
          el.textContent = `⏱ ${formatTime(secondsLeft)}`;
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          el.textContent = "🔔 Pause !";
        }
      }, 1000);
    }
  };
})();