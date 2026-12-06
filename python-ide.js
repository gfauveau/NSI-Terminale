let pyodideInstance = null;
let isPyodideReady = false;
const activeEditors = {};

/* =========================================
   1. INITIALISATION PYTHON (PYODIDE)
   ========================================= */
async function initPython() {
    const statusEl = document.getElementById("pyodide-status");
    try {
        if (!pyodideInstance) {
            pyodideInstance = await loadPyodide();
        }
        isPyodideReady = true;
        if (statusEl) {
            statusEl.textContent = "✓ Python prêt";
            statusEl.className = "status-ready";
        }
        document.querySelectorAll(".btn-run").forEach(btn => btn.disabled = false);
    } catch (err) {
        if (statusEl) {
            statusEl.textContent = "✗ Erreur Python";
        }
        console.error(err);
    }
}

window.createExerciseEditor = function(exoId, starterCode) {
    const textarea = document.getElementById(`editor-${exoId}`);
    if (!textarea) return;

    const isLight = document.body.classList.contains("light-theme");
    const cm = CodeMirror.fromTextArea(textarea, {
        mode: "python",
        theme: isLight ? "eclipse" : "dracula",
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        indentWithTabs: false,
        viewportMargin: Infinity,
        extraKeys: {
            "Tab": function(instance) {
                if (instance.somethingSelected()) {
                    instance.indentSelection("add");
                } else {
                    instance.replaceSelection("    ", "end");
                }
            },
            "Ctrl-Enter": function() {
                window.runExerciseCode(exoId);
            },
            "Cmd-Enter": function() {
                window.runExerciseCode(exoId);
            }
        }
    });

    cm.setValue(starterCode);
    activeEditors[exoId] = { cm, starterCode };
};

window.runExerciseCode = async function(exoId) {
    if (!pyodideInstance || !activeEditors[exoId]) return;

    const code = activeEditors[exoId].cm.getValue();
    const outputEl = document.getElementById(`output-${exoId}`);
    outputEl.classList.remove("error");
    outputEl.textContent = "Exécution en cours...";

    let logs = [];
    try {
        pyodideInstance.setStdout({
            batched: (text) => logs.push(text)
        });
        pyodideInstance.setStderr({
            batched: (text) => logs.push("[Erreur] " + text)
        });

        await pyodideInstance.runPythonAsync(code);
        outputEl.textContent = logs.length > 0
            ? logs.join("\n")
            : "✓ Code exécuté sans erreur (aucun affichage print).";
    } catch (err) {
        outputEl.classList.add("error");
        outputEl.textContent = err.toString();
    }
};

window.resetExerciseCode = function(exoId) {
    if (!activeEditors[exoId]) return;
    activeEditors[exoId].cm.setValue(activeEditors[exoId].starterCode);
    const outputEl = document.getElementById(`output-${exoId}`);
    outputEl.classList.remove("error");
    outputEl.textContent = "Code réinitialisé.";
};

/* =========================================
   2. GESTION MODE SOMBRE / MODE CLAIR
   ========================================= */
function initThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    const savedTheme = localStorage.getItem("nsi-theme");

    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        toggleBtn.textContent = "🌙 Mode sombre";
    }

    toggleBtn.addEventListener("click", () => {
        const isLight = document.body.classList.toggle("light-theme");
        localStorage.setItem("nsi-theme", isLight ? "light" : "dark");
        toggleBtn.textContent = isLight ? "🌙 Mode sombre" : "☀️ Mode clair";

        Object.values(activeEditors).forEach(({ cm }) => {
            cm.setOption("theme", isLight ? "eclipse" : "dracula");
        });
    });
}

/* =========================================
   3. WIDGET TIMER POMODORO (25 min / 5 min)
   ========================================= */
function initPomodoro() {
    const WORK_TIME = 25 * 60;
    const BREAK_TIME = 5 * 60;

    let isWorkMode = true;
    let timeLeft = WORK_TIME;
    let timerInterval = null;

    const displayEl = document.getElementById("pomo-display");
    const modeLabelEl = document.getElementById("pomo-mode-label");
    const toggleBtn = document.getElementById("pomo-toggle");
    const resetBtn = document.getElementById("pomo-reset");
    const switchBtn = document.getElementById("pomo-switch");

    function updateDisplay() {
        const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
        const secs = (timeLeft % 60).toString().padStart(2, "0");
        displayEl.textContent = `${mins}:${secs}`;
    }

    function playChime() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.15, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.6);
        } catch (e) {}
    }

    function switchMode() {
        clearInterval(timerInterval);
        timerInterval = null;
        toggleBtn.textContent = "▶";
        isWorkMode = !isWorkMode;
        timeLeft = isWorkMode ? WORK_TIME : BREAK_TIME;
        modeLabelEl.textContent = isWorkMode ? "Travail" : "Pause";
        modeLabelEl.classList.toggle("break-mode", !isWorkMode);
        updateDisplay();
    }

    toggleBtn.addEventListener("click", () => {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
            toggleBtn.textContent = "▶";
        } else {
            toggleBtn.textContent = "⏸";
            timerInterval = setInterval(() => {
                if (timeLeft > 0) {
                    timeLeft--;
                    updateDisplay();
                } else {
                    playChime();
                    switchMode();
                }
            }, 1000);
        }
    });

    resetBtn.addEventListener("click", () => {
        clearInterval(timerInterval);
        timerInterval = null;
        toggleBtn.textContent = "▶";
        timeLeft = isWorkMode ? WORK_TIME : BREAK_TIME;
        updateDisplay();
    });

    switchBtn.addEventListener("click", switchMode);
    updateDisplay();
}

document.addEventListener("DOMContentLoaded", () => {
    initThemeToggle();
    initPomodoro();
    initPython();
});