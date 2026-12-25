// ---------- 1. Data ----------

// "factor" means: how many base units are in 1 of this unit.
// Example: the base unit of length is the metre, so km has a factor of 1000.
// Temperature has no factors because its scales do not all start at zero.
const CATEGORIES = {
  length: {
    defaultFrom: "km",
    defaultTo: "m",
    units: {
      mm: { name: "Millimetre", symbol: "mm", factor: 0.001 },
      cm: { name: "Centimetre", symbol: "cm", factor: 0.01 },
      m: { name: "Metre", symbol: "m", factor: 1 },
      km: { name: "Kilometre", symbol: "km", factor: 1000 },
      inch: { name: "Inch", symbol: "in", factor: 0.0254 },
      foot: { name: "Foot", symbol: "ft", factor: 0.3048 },
      yard: { name: "Yard", symbol: "yd", factor: 0.9144 },
      mile: { name: "Mile", symbol: "mi", factor: 1609.344 }
    }
  },
  weight: {
    defaultFrom: "kg",
    defaultTo: "lb",
    units: {
      mg: { name: "Milligram", symbol: "mg", factor: 0.000001 },
      g: { name: "Gram", symbol: "g", factor: 0.001 },
      kg: { name: "Kilogram", symbol: "kg", factor: 1 },
      tonne: { name: "Tonne", symbol: "t", factor: 1000 },
      oz: { name: "Ounce", symbol: "oz", factor: 0.028349523125 },
      lb: { name: "Pound", symbol: "lb", factor: 0.45359237 },
      stone: { name: "Stone", symbol: "st", factor: 6.35029318 }
    }
  },
  temperature: {
    defaultFrom: "celsius",
    defaultTo: "fahrenheit",
    units: {
      celsius: { name: "Celsius", symbol: "°C" },
      fahrenheit: { name: "Fahrenheit", symbol: "°F" },
      kelvin: { name: "Kelvin", symbol: "K" }
    }
  },
  area: {
    defaultFrom: "m2",
    defaultTo: "ft2",
    units: {
      cm2: { name: "Square centimetre", symbol: "cm²", factor: 0.0001 },
      m2: { name: "Square metre", symbol: "m²", factor: 1 },
      hectare: { name: "Hectare", symbol: "ha", factor: 10000 },
      km2: { name: "Square kilometre", symbol: "km²", factor: 1000000 },
      in2: { name: "Square inch", symbol: "in²", factor: 0.00064516 },
      ft2: { name: "Square foot", symbol: "ft²", factor: 0.09290304 },
      acre: { name: "Acre", symbol: "ac", factor: 4046.8564224 },
      mi2: { name: "Square mile", symbol: "mi²", factor: 2589988.110336 }
    }
  },
  speed: {
    defaultFrom: "kmh",
    defaultTo: "mph",
    units: {
      ms: { name: "Metre per second", symbol: "m/s", factor: 1 },
      kmh: { name: "Kilometre per hour", symbol: "km/h", factor: 1000 / 3600 },
      mph: { name: "Mile per hour", symbol: "mph", factor: 0.44704 },
      fts: { name: "Foot per second", symbol: "ft/s", factor: 0.3048 },
      knot: { name: "Knot", symbol: "kn", factor: 1852 / 3600 }
    }
  },
  time: {
    defaultFrom: "hour",
    defaultTo: "minute",
    units: {
      millisecond: { name: "Millisecond", symbol: "ms", factor: 0.001 },
      second: { name: "Second", symbol: "s", factor: 1 },
      minute: { name: "Minute", symbol: "min", factor: 60 },
      hour: { name: "Hour", symbol: "h", factor: 3600 },
      day: { name: "Day", symbol: "d", factor: 86400 },
      week: { name: "Week", symbol: "wk", factor: 604800 },
      year: { name: "Year (365 days)", symbol: "yr", factor: 31536000 }
    }
  }
};

// The lowest possible temperature, written in each unit
const ABSOLUTE_ZERO = { celsius: -273.15, fahrenheit: -459.67, kelvin: 0 };

const TEMPERATURE_FORMULAS = {
  celsius: { fahrenheit: "°F = (°C × 9/5) + 32", kelvin: "K = °C + 273.15" },
  fahrenheit: { celsius: "°C = (°F − 32) × 5/9", kelvin: "K = (°F − 32) × 5/9 + 273.15" },
  kelvin: { celsius: "°C = K − 273.15", fahrenheit: "°F = (K − 273.15) × 9/5 + 32" }
};

const HISTORY_KEY = "unit-converter-history";
const THEME_KEY = "unit-converter-theme";
const MAX_HISTORY = 5;
const SAVE_DELAY = 1000; // milliseconds

// ---------- 2. Page elements ----------

const valueInput = document.getElementById("value-input");
const fromSelect = document.getElementById("from-select");
const toSelect = document.getElementById("to-select");
const messageText = document.getElementById("message");
const resultOutput = document.getElementById("result");
const formulaText = document.getElementById("formula");
const copyButton = document.getElementById("copy-button");
const copyStatus = document.getElementById("copy-status");
const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const clearButton = document.getElementById("clear-button");
const themeButton = document.getElementById("theme-button");

// Remembers the waiting "save to history" timer so it can be cancelled
let saveTimer;

// ---------- 3. Conversion ----------

function convertWithFactors(value, fromUnit, toUnit) {
  // Going through the base unit means we need one factor per unit,
  // instead of a separate formula for every possible pair.
  const valueInBaseUnit = value * fromUnit.factor;
  return valueInBaseUnit / toUnit.factor;
}

function toCelsius(value, unitKey) {
  if (unitKey === "fahrenheit") return (value - 32) * 5 / 9;
  if (unitKey === "kelvin") return value - 273.15;
  return value;
}

function fromCelsius(celsius, unitKey) {
  if (unitKey === "fahrenheit") return celsius * 9 / 5 + 32;
  if (unitKey === "kelvin") return celsius + 273.15;
  return celsius;
}

function convertTemperature(value, fromKey, toKey) {
  if (fromKey === toKey) return value;
  const converted = fromCelsius(toCelsius(value, fromKey), toKey);
  // Adding and subtracting decimals leaves tiny errors (like 0.00000000000006),
  // so we round them away here.
  return Number(converted.toFixed(10));
}

function convert(value, category, fromKey, toKey) {
  if (category === "temperature") {
    return convertTemperature(value, fromKey, toKey);
  }
  const units = CATEGORIES[category].units;
  return convertWithFactors(value, units[fromKey], units[toKey]);
}

// ---------- 4. Text helpers ----------

function formatNumber(number) {
  // Small numbers keep 6 significant digits, otherwise 0.0000012 would become 0
  if (Math.abs(number) < 1) return String(Number(number.toPrecision(6)));
  // 15 digits is the limit of what JavaScript numbers store accurately
  const accurate = Number(number.toPrecision(15));
  return String(Number(accurate.toFixed(6)));
}

function getFormula(category, fromKey, toKey) {
  const units = CATEGORIES[category].units;
  const from = units[fromKey].symbol;
  const to = units[toKey].symbol;

  if (fromKey === toKey) return "Both units are the same, so the value does not change.";
  if (category === "temperature") return TEMPERATURE_FORMULAS[fromKey][toKey];
  return `1 ${from} = ${formatNumber(convert(1, category, fromKey, toKey))} ${to}`;
}

// Returns an error message, or an empty string when the input is fine
function getInputError(category, fromKey) {
  // The browser gives an empty value for text like "abc", and sets badInput
  if (valueInput.validity.badInput) return "Please enter a valid number, such as 12.5.";
  if (valueInput.value === "") return "Enter a number to see the result.";

  const value = Number(valueInput.value);
  if (category === "temperature" && value < ABSOLUTE_ZERO[fromKey]) {
    const symbol = CATEGORIES.temperature.units[fromKey].symbol;
    return `Temperature cannot be below absolute zero (${ABSOLUTE_ZERO[fromKey]} ${symbol}).`;
  }
  if (category !== "temperature" && value < 0) {
    return "Negative values are only allowed for temperature.";
  }
  return "";
}

// ---------- 5. Updating the page ----------

function getCategory() {
  return document.querySelector('input[name="category"]:checked').value;
}

function fillSelect(select, units, selectedKey) {
  select.replaceChildren(); // removes the old options
  for (const key in units) {
    const label = `${units[key].name} (${units[key].symbol})`;
    select.add(new Option(label, key));
  }
  select.value = selectedKey;
}

function showUnits() {
  const category = CATEGORIES[getCategory()];
  fillSelect(fromSelect, category.units, category.defaultFrom);
  fillSelect(toSelect, category.units, category.defaultTo);
}

function showError(message) {
  messageText.textContent = message;
  valueInput.setAttribute("aria-invalid", "true");
  resultOutput.textContent = "—";
  copyButton.disabled = true;
}

function showResult(text) {
  messageText.textContent = "";
  valueInput.removeAttribute("aria-invalid");
  resultOutput.textContent = text;
  copyButton.disabled = false;
}

function updateResult() {
  const category = getCategory();
  const fromKey = fromSelect.value;
  const toKey = toSelect.value;

  clearTimeout(saveTimer); // the old conversion is out of date
  copyStatus.textContent = "";
  formulaText.textContent = getFormula(category, fromKey, toKey);

  const error = getInputError(category, fromKey);
  if (error) {
    showError(error);
    return;
  }

  const result = convert(Number(valueInput.value), category, fromKey, toKey);
  if (!Number.isFinite(result)) {
    showError("That number is too large to convert.");
    return;
  }
  showResult(`${formatNumber(result)} ${CATEGORIES[category].units[toKey].symbol}`);
}

function updateAndSave() {
  updateResult();
  // Wait until typing stops, otherwise typing 125 would save 1, 12 and 125
  saveTimer = setTimeout(saveConversion, SAVE_DELAY);
}

function changeCategory() {
  showUnits();
  updateResult();
}

function swapUnits() {
  const oldFrom = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = oldFrom;
  updateAndSave();
}

async function copyResult() {
  try {
    await navigator.clipboard.writeText(resultOutput.textContent);
    copyStatus.textContent = "Copied!";
  } catch (error) {
    // Some browsers block copying, so tell the user what to do instead
    copyStatus.textContent = "Could not copy. Please select the result and copy it.";
  }
}

// ---------- 6. Saving in localStorage ----------

// localStorage can be blocked (for example by privacy settings).
// try/catch keeps the converter working even then.
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn("Could not save to localStorage", error);
  }
}

function loadHistory() {
  try {
    const history = JSON.parse(readStorage(HISTORY_KEY));
    return Array.isArray(history) ? history : [];
  } catch (error) {
    return []; // the saved text was damaged, so start again
  }
}

function saveConversion() {
  if (copyButton.disabled) return; // disabled means there is no valid result

  const symbol = CATEGORIES[getCategory()].units[fromSelect.value].symbol;
  const entry = `${Number(valueInput.value)} ${symbol} = ${resultOutput.textContent}`;
  const history = loadHistory();
  if (history[0] === entry) return; // do not save the same thing twice in a row

  history.unshift(entry); // newest first
  writeStorage(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
  showHistory();
}

function showHistory() {
  const history = loadHistory();
  historyList.replaceChildren();
  for (const entry of history) {
    const item = document.createElement("li");
    item.textContent = entry;
    historyList.append(item);
  }
  historyEmpty.hidden = history.length > 0;
  clearButton.disabled = history.length === 0;
}

function clearHistory() {
  clearTimeout(saveTimer); // stops a waiting save from appearing after clearing
  writeStorage(HISTORY_KEY, "[]");
  showHistory();
}

// ---------- 7. Dark and light mode ----------

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  // The button says what will happen when you press it
  themeButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

function getStartingTheme() {
  const savedTheme = readStorage(THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") return savedTheme;
  // First visit: follow the setting of the user's device
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

function toggleTheme() {
  const newTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(newTheme);
  writeStorage(THEME_KEY, newTheme);
}

// ---------- 8. Start the app ----------

function startApp() {
  valueInput.addEventListener("input", updateAndSave);
  fromSelect.addEventListener("change", updateAndSave);
  toSelect.addEventListener("change", updateAndSave);
  for (const radio of document.querySelectorAll('input[name="category"]')) {
    radio.addEventListener("change", changeCategory);
  }
  document.getElementById("swap-button").addEventListener("click", swapUnits);
  copyButton.addEventListener("click", copyResult);
  clearButton.addEventListener("click", clearHistory);
  themeButton.addEventListener("click", toggleTheme);

  applyTheme(getStartingTheme());
  changeCategory();
  showHistory();
}

startApp();
