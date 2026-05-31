const fallbackLanguages = [
  {
    id: "python",
    label: "Python 3",
    starterCode:
      's = input().strip()\ni, j = 0, len(s) - 1\nis_palindrome = True\n\nwhile i < j:\n    if s[i] != s[j]:\n        is_palindrome = False\n        break\n    i += 1\n    j -= 1\n\nprint("Yes" if is_palindrome else "No")\n',
  },
  {
    id: "javascript",
    label: "JavaScript",
    starterCode:
      'const fs = require("fs");\nconst s = fs.readFileSync(0, "utf8").trim();\nlet i = 0;\nlet j = s.length - 1;\nlet isPalindrome = true;\n\nwhile (i < j) {\n  if (s[i] !== s[j]) {\n    isPalindrome = false;\n    break;\n  }\n  i++;\n  j--;\n}\n\nconsole.log(isPalindrome ? "Yes" : "No");\n',
  },
  {
    id: "cpp",
    label: "C++ 17",
    starterCode:
      '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n\n    int i = 0, j = (int)s.size() - 1;\n    bool isPalindrome = true;\n\n    while (i < j) {\n        if (s[i] != s[j]) {\n            isPalindrome = false;\n            break;\n        }\n        i++;\n        j--;\n    }\n\n    cout << (isPalindrome ? "Yes" : "No");\n    return 0;\n}\n',
  },
];

let languages = fallbackLanguages;
let currentUser = null;
let authToken = localStorage.getItem("coderankToken") || "";

const language = document.getElementById("language");
const code = document.getElementById("code");
const stdin = document.getElementById("stdin");
const output = document.getElementById("output");
const runBtn = document.getElementById("runBtn");
const resetBtn = document.getElementById("resetBtn");
const meta = document.getElementById("meta");
const apiStatus = document.getElementById("apiStatus");
const runnerStatus = document.getElementById("runnerStatus");
const runnerTab = document.getElementById("runnerTab");
const historyTab = document.getElementById("historyTab");
const runnerView = document.getElementById("runnerView");
const historyView = document.getElementById("historyView");
const authState = document.getElementById("authState");
const nameInput = document.getElementById("nameInput");
const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const logoutBtn = document.getElementById("logoutBtn");
const refreshHistoryBtn = document.getElementById("refreshHistoryBtn");
const historyList = document.getElementById("historyList");

function authHeaders() {
  return authToken ? { Authorization: `Bearer ${authToken}` } : {};
}

function setStatus(element, text, className) {
  element.textContent = text;
  const baseClass = element.classList.contains("connection") ? "connection" : "run-state";
  element.className = `${baseClass} ${className || ""}`.trim();
}

function selectedLanguage() {
  return languages.find((item) => item.id === language.value) || languages[0];
}

function loadStarterCode() {
  code.value = selectedLanguage().starterCode || "";
}

function renderLanguages() {
  language.innerHTML = languages
    .map((item) => `<option value="${item.id}">${item.label}</option>`)
    .join("");
  loadStarterCode();
}

function showView(view) {
  const showHistory = view === "history";
  runnerView.classList.toggle("hidden", showHistory);
  historyView.classList.toggle("hidden", !showHistory);
  runnerTab.classList.toggle("active", !showHistory);
  historyTab.classList.toggle("active", showHistory);

  if (showHistory) {
    loadHistory();
  }
}

function renderAuthState() {
  if (currentUser) {
    authState.innerHTML = `Logged in as <strong>${currentUser.name}</strong> (${currentUser.email})`;
    nameInput.classList.add("hidden");
    emailInput.classList.add("hidden");
    passwordInput.classList.add("hidden");
    loginBtn.classList.add("hidden");
    registerBtn.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    return;
  }

  authState.textContent = "Continue as guest or login to save submissions.";
  nameInput.classList.remove("hidden");
  emailInput.classList.remove("hidden");
  passwordInput.classList.remove("hidden");
  loginBtn.classList.remove("hidden");
  registerBtn.classList.remove("hidden");
  logoutBtn.classList.add("hidden");
}

async function checkHealth() {
  try {
    const res = await fetch("/health");
    if (!res.ok) throw new Error("API unavailable");
    setStatus(apiStatus, "API Online", "ok");
  } catch (_error) {
    setStatus(apiStatus, "API Offline", "fail");
  }
}

async function loadLanguages() {
  try {
    const res = await fetch("/api/executions/languages");
    const json = await res.json();
    if (res.ok && json.data && Array.isArray(json.data.languages)) {
      languages = json.data.languages;
    }
  } catch (_error) {
    languages = fallbackLanguages;
  }

  renderLanguages();
}

async function restoreSession() {
  if (!authToken) {
    renderAuthState();
    return;
  }

  try {
    const res = await fetch("/api/auth/me", {
      headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "Session expired");
    currentUser = json.data.user;
  } catch (_error) {
    authToken = "";
    currentUser = null;
    localStorage.removeItem("coderankToken");
  }

  renderAuthState();
}

async function submitAuth(mode) {
  const payload =
    mode === "register"
      ? {
          name: nameInput.value.trim(),
          email: emailInput.value.trim(),
          password: passwordInput.value,
        }
      : {
          email: emailInput.value.trim(),
          password: passwordInput.value,
        };

  try {
    authState.textContent = mode === "register" ? "Creating account..." : "Logging in...";
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();

    if (!res.ok) {
      throw new Error(json.message || "Authentication failed");
    }

    currentUser = json.data.user;
    authToken = json.data.token;
    localStorage.setItem("coderankToken", authToken);
    passwordInput.value = "";
    renderAuthState();
    loadHistory();
  } catch (error) {
    authState.textContent = error.message;
  }
}

function renderHistory(items) {
  if (!currentUser) {
    historyList.textContent = "Login to view your saved submissions.";
    return;
  }

  if (!items.length) {
    historyList.textContent = "No submissions yet. Run code while logged in to save it here.";
    return;
  }

  historyList.innerHTML = items
    .map((item) => {
      const statusClass = item.status === "success" ? "" : "fail";
      const createdAt = item.createdAt ? new Date(item.createdAt).toLocaleString() : "Just now";
      const resultText = item.stdout || item.stderr || item.error || "(no output)";

      return `
        <article class="history-item">
          <div class="history-row">
            <span class="history-language">${item.language}</span>
            <span class="history-status ${statusClass}">${item.status}</span>
          </div>
          <div class="history-meta">
            <span>${item.durationMs}ms</span>
            <span>${item.runner || "runner"}</span>
            <span>${createdAt}</span>
          </div>
          <pre class="history-output">${escapeHtml(resultText)}</pre>
        </article>
      `;
    })
    .join("");
}

async function loadHistory() {
  if (!currentUser) {
    renderHistory([]);
    return;
  }

  try {
    historyList.textContent = "Loading submissions...";
    const res = await fetch("/api/executions/history", {
      headers: authHeaders(),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || "History unavailable");
    renderHistory(json.data.executions || []);
  } catch (error) {
    historyList.textContent = error.message;
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

language.addEventListener("change", loadStarterCode);

resetBtn.addEventListener("click", () => {
  loadStarterCode();
  stdin.value = "malayalam";
  output.textContent = "Run code to see the result.";
  meta.textContent = "Ready";
  setStatus(runnerStatus, "Ready", "");
});

runnerTab.addEventListener("click", () => showView("runner"));
historyTab.addEventListener("click", () => showView("history"));
refreshHistoryBtn.addEventListener("click", loadHistory);
loginBtn.addEventListener("click", () => submitAuth("login"));
registerBtn.addEventListener("click", () => submitAuth("register"));

logoutBtn.addEventListener("click", () => {
  authToken = "";
  currentUser = null;
  localStorage.removeItem("coderankToken");
  renderAuthState();
  renderHistory([]);
});

runBtn.addEventListener("click", async () => {
  runBtn.disabled = true;
  output.textContent = "Running code...";
  meta.textContent = "Working";
  setStatus(runnerStatus, "Running", "work");

  try {
    const res = await fetch("/api/executions/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        language: language.value,
        code: code.value,
        stdin: stdin.value,
      }),
    });
    const json = await res.json();

    if (!res.ok) {
      const details = json.details && json.details.command ? `\n\n${json.details.command}` : "";
      throw new Error(`${json.message || "Execution failed"}${details}`);
    }

    const result = json.data;
    const text = [result.stdout, result.stderr].filter(Boolean).join("\n");
    output.textContent = text || "(no output)";
    meta.textContent = `${result.status} | ${result.durationMs}ms | ${result.runner || "runner"}`;
    setStatus(
      runnerStatus,
      result.status === "success" ? "Run Passed" : "Run Failed",
      result.status === "success" ? "ok" : "fail"
    );

    if (currentUser) {
      loadHistory();
    }
  } catch (error) {
    output.textContent = error.message;
    meta.textContent = "Failed";
    setStatus(runnerStatus, "Runner Error", "fail");
  } finally {
    runBtn.disabled = false;
  }
});

loadLanguages();
stdin.value = "malayalam";
checkHealth();
restoreSession();
