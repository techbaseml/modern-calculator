const display = document.querySelector("#display");
const history = document.querySelector("#history");
const keypad = document.querySelector("#keypad");
const normalMode = document.querySelector("#normalMode");
const scientificMode = document.querySelector("#scientificMode");
const wallpaperToggle = document.querySelector("#wallpaperToggle");
const wallpaperPanel = document.querySelector("#wallpaperPanel");
const closeWallpapers = document.querySelector("#closeWallpapers");
const wallpaperGrid = document.querySelector("#wallpaperGrid");

const wallpaperNames = [
  "Harbor", "Morning", "Forest", "Sunset", "Aurora",
  "Meadow", "Amber", "Steel", "Sky", "Bloom",
  "Lagoon", "Orbit", "Rose", "Mint", "Ribbon",
  "Neon", "Metro", "Dotted", "Angle", "Studio"
];

let expression = "";
let justSolved = false;

function refreshDisplay() {
  display.textContent = expression || "0";
  display.title = expression || "0";
}

function setHistory(value) {
  history.textContent = value || "\u00a0";
}

function appendNumber(value) {
  if (justSolved) {
    expression = "";
    justSolved = false;
  }
  expression += value;
  refreshDisplay();
}

function appendDecimal() {
  const current = expression.split(/[+\-*/^()]/).pop();
  if (!current.includes(".")) {
    expression += current ? "." : "0.";
  }
  refreshDisplay();
}

function appendOperator(value) {
  if (!expression && value !== "-") return;
  justSolved = false;
  if (/[+\-*/^]$/.test(expression)) {
    expression = expression.slice(0, -1);
  }
  expression += value;
  refreshDisplay();
}

function insertFunction(value) {
  if (justSolved) {
    justSolved = false;
  }
  expression += `${value}(`;
  refreshDisplay();
}

function insertConstant(value) {
  if (justSolved) {
    expression = "";
    justSolved = false;
  }
  expression += value;
  refreshDisplay();
}

function applyUnary(type) {
  if (!expression) return;
  try {
    const value = calculate(expression);
    let result = value;
    if (type === "sqrt") result = Math.sqrt(value);
    if (type === "square") result = value * value;
    if (!Number.isFinite(result)) throw new Error("Invalid result");
    setHistory(`${type === "sqrt" ? "√" : "sqr"}(${formatNumber(value)})`);
    expression = formatNumber(result);
    justSolved = true;
    refreshDisplay();
  } catch {
    showError();
  }
}

function toggleSign() {
  if (!expression) return;
  const match = expression.match(/(-?\d+\.?\d*)$/);
  if (!match) return;
  const value = match[0];
  const start = expression.length - value.length;
  expression = expression.slice(0, start) + String(Number(value) * -1);
  refreshDisplay();
}

function percent() {
  if (!expression) return;
  const match = expression.match(/(\d+\.?\d*)$/);
  if (!match) return;
  const value = String(Number(match[0]) / 100);
  expression = expression.slice(0, expression.length - match[0].length) + value;
  refreshDisplay();
}

function backspace() {
  expression = expression.slice(0, -1);
  justSolved = false;
  refreshDisplay();
}

function clearAll() {
  expression = "";
  justSolved = false;
  setHistory("");
  refreshDisplay();
}

function solve() {
  if (!expression) return;
  try {
    const result = calculate(expression);
    if (!Number.isFinite(result)) throw new Error("Invalid result");
    setHistory(expression);
    expression = formatNumber(result);
    justSolved = true;
    refreshDisplay();
  } catch {
    showError();
  }
}

function showError() {
  setHistory(expression || "");
  expression = "";
  display.textContent = "Error";
  justSolved = true;
}

function formatNumber(value) {
  const rounded = Math.round((value + Number.EPSILON) * 1e12) / 1e12;
  return String(rounded);
}

function calculate(raw) {
  const prepared = raw
    .replaceAll("π", "Math.PI")
    .replace(/\be\b/g, "Math.E")
    .replaceAll("^", "**");

  if (!/^[0-9+\-*/().\sA-Za-z_*]+$/.test(prepared)) {
    throw new Error("Unsafe expression");
  }

  const helpers = {
    sin: (degree) => Math.sin(degree * Math.PI / 180),
    cos: (degree) => Math.cos(degree * Math.PI / 180),
    tan: (degree) => Math.tan(degree * Math.PI / 180),
    log: Math.log10,
    ln: Math.log
  };
  const fn = new Function("sin", "cos", "tan", "log", "ln", `"use strict"; return (${prepared});`);
  return fn(helpers.sin, helpers.cos, helpers.tan, helpers.log, helpers.ln);
}

function setMode(mode) {
  const scientific = mode === "scientific";
  keypad.classList.toggle("scientific-hidden", !scientific);
  normalMode.classList.toggle("active", !scientific);
  scientificMode.classList.toggle("active", scientific);
  normalMode.setAttribute("aria-selected", String(!scientific));
  scientificMode.setAttribute("aria-selected", String(scientific));
}

function setWallpaper(index) {
  document.body.className = `wallpaper-${index}`;
  localStorage.setItem("calculator-wallpaper", String(index));
  document.querySelectorAll(".wallpaper-choice").forEach((button) => {
    button.classList.toggle("active", button.dataset.wallpaper === String(index));
  });
}

function setWallpaperPanel(open) {
  wallpaperPanel.classList.toggle("open", open);
  document.querySelector(".app-shell").classList.toggle("wallpaper-open", open);
  wallpaperToggle.setAttribute("aria-expanded", String(open));
}

function buildWallpapers() {
  wallpaperNames.forEach((name, index) => {
    const number = index + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.className = `wallpaper-choice wallpaper-swatch-${number}`;
    button.dataset.wallpaper = String(number);
    button.setAttribute("aria-label", `Use ${name} wallpaper`);
    button.innerHTML = `<span>${number}. ${name}</span>`;
    button.addEventListener("click", () => setWallpaper(number));
    wallpaperGrid.appendChild(button);
  });
}

keypad.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const { action, value } = button.dataset;
  if (action === "number") appendNumber(value);
  if (action === "decimal") appendDecimal();
  if (action === "operator") appendOperator(value);
  if (action === "fn") insertFunction(value);
  if (action === "constant") insertConstant(value);
  if (action === "unary") applyUnary(value);
  if (action === "paren") {
    expression += value;
    refreshDisplay();
  }
  if (action === "sign") toggleSign();
  if (action === "percent") percent();
  if (action === "backspace") backspace();
  if (action === "clear") clearAll();
  if (action === "equals") solve();
});

document.addEventListener("keydown", (event) => {
  const key = event.key;
  if (/^\d$/.test(key)) appendNumber(key);
  if (key === ".") appendDecimal();
  if (["+", "-", "*", "/", "^"].includes(key)) appendOperator(key);
  if (key === "Enter" || key === "=") {
    event.preventDefault();
    solve();
  }
  if (key === "Backspace") backspace();
  if (key === "Escape") clearAll();
  if (key === "%") percent();
  if (key === "(" || key === ")") {
    expression += key;
    refreshDisplay();
  }
});

normalMode.addEventListener("click", () => setMode("normal"));
scientificMode.addEventListener("click", () => setMode("scientific"));
wallpaperToggle.addEventListener("click", () => {
  setWallpaperPanel(!wallpaperPanel.classList.contains("open"));
});
closeWallpapers.addEventListener("click", () => setWallpaperPanel(false));

buildWallpapers();
setWallpaper(Number(localStorage.getItem("calculator-wallpaper")) || 1);
setWallpaperPanel(false);
refreshDisplay();
