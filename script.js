// North Star Bakery - Touchstone 4
// Store only product IDs and the request type, never personal information.
"use strict";

const products = [
  { id: "loaf", name: "Signature Loaf", price: "$5–$10" },
  { id: "croissant", name: "Croissants", price: "$3–$6" },
  { id: "cake", name: "Celebration Cake", price: "$25–$60" }
];

const storageKeys = {
  favorites: "northStarFavorites",
  requestType: "northStarRequestType"
};

const fieldIds = ["name", "email", "type", "pickup", "details"];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function loadFavorites() {
  const saved = readStorage(storageKeys.favorites, []);
  return Array.isArray(saved)
    ? [...new Set(saved.filter(id => products.some(product => product.id === id)))]
    : [];
}

let favorites = loadFavorites();
const get = id => document.getElementById(id);

function favoriteNames() {
  return products.filter(product => favorites.includes(product.id))
    .map(product => product.name);
}

function renderFavorites() {
  const names = favoriteNames();
  get("favorite-count").textContent = names.length
    ? names.length + (names.length === 1 ? " favorite saved." : " favorites saved.")
    : "No favorites yet.";
  const list = get("favorite-list");
  list.replaceChildren();
  names.forEach(name => {
    const li = document.createElement("li");
    li.textContent = name;
    list.append(li);
  });
  get("clear-favorites").disabled = names.length === 0;
  get("favorite-options").querySelectorAll("button").forEach(button => {
    const selected = favorites.includes(button.dataset.product);
    const product = products.find(item => item.id === button.dataset.product);
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = selected ? "Remove " + product.name : "Save " + product.name;
  });
}

function saveFavorites() {
  const saved = writeStorage(storageKeys.favorites, favorites);
  get("storage-note").textContent = saved
    ? "Favorites are saved in this browser, not sent to the bakery."
    : "Browser storage is unavailable. Your choices will last on this page only.";
}

function toggleFavorite(id) {
  favorites = favorites.includes(id)
    ? favorites.filter(item => item !== id)
    : [...favorites, id];
  saveFavorites();
  renderFavorites();
}

function initializeFavorites() {
  const widget = get("favorites-widget");
  if (!widget) return;
  widget.hidden = false;
  products.forEach(product => {
    const option = document.createElement("div");
    option.className = "favorite-option";
    const title = document.createElement("strong");
    title.textContent = product.name;
    const price = document.createElement("span");
    price.textContent = product.price;
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.product = product.id;
    button.addEventListener("click", () => toggleFavorite(product.id));
    option.append(title, price, button);
    get("favorite-options").append(option);
  });
  get("clear-favorites").addEventListener("click", () => {
    favorites = [];
    saveFavorites();
    renderFavorites();
  });
  renderFavorites();
}

function todayDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function showFieldError(id, message) {
  const field = get(id);
  get(id + "-error").textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function validateField(id) {
  const value = get(id).value.trim();
  let message = "";
  if (id === "name" && value.length < 2) {
    message = "Please enter your name (at least 2 characters).";
  } else if (id === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    message = "Please enter a valid email address, such as name@example.com.";
  } else if (id === "type" && !["preorder", "question"].includes(value)) {
    message = "Please select a request type.";
  } else if (id === "pickup" && get("type").value === "preorder" && !value) {
    message = "Please choose a pickup date for your preorder.";
  } else if (id === "pickup" && value && value < todayDate()) {
    message = "Please choose today or a future pickup date.";
  } else if (id === "details" && value.length < 10) {
    message = "Please enter at least 10 characters describing your request.";
  }
  showFieldError(id, message);
  return !message;
}

function insertFavoriteDetails() {
  const text = favoriteNames().join(", ");
  if (!text) return;
  const field = get("details");
  const line = "Interested in: " + text + ".";
  if (!field.value.includes(line)) {
    field.value = field.value.trim() ? field.value.trim() + "\n" + line : line;
  }
  if (field.getAttribute("aria-invalid") === "true") validateField("details");
  get("saved-status").textContent = "Favorites added to item details.";
}

function updatePickupRequirement() {
  get("pickup").required = get("type").value === "preorder";
}

function initializeForm() {
  const form = get("request-form");
  if (!form) return;
  // Keep native HTML validation available when JavaScript is disabled.
  // With JavaScript enabled, inline messages replace browser popups.
  form.noValidate = true;
  get("pickup").min = todayDate();

  const rememberedType = readStorage(storageKeys.requestType, "");
  if (["preorder", "question"].includes(rememberedType)) {
    get("type").value = rememberedType;
  }
  updatePickupRequirement();

  const names = favoriteNames();
  if (names.length) {
    get("saved-favorites").hidden = false;
    get("saved-items").textContent = names.join(", ");
    if (!get("details").value.trim()) insertFavoriteDetails();
    get("insert-favorites").addEventListener("click", insertFavoriteDetails);
  }

  get("type").addEventListener("change", () => {
    writeStorage(storageKeys.requestType, get("type").value);
    updatePickupRequirement();
    if (get("pickup").getAttribute("aria-invalid") === "true") validateField("pickup");
  });

  fieldIds.forEach(id => {
    const field = get(id);
    const event = (id === "type" || id === "pickup") ? "change" : "input";
    field.addEventListener(event, () => {
      if (field.getAttribute("aria-invalid") === "true") validateField(id);
      get("form-status").textContent = "";
    });
  });

  form.addEventListener("submit", event => {
    event.preventDefault(); // Static coursework site: no actual order is transmitted.
    const invalid = fieldIds.filter(id => !validateField(id));
    const status = get("form-status");
    if (invalid.length) {
      status.textContent = "Please correct the highlighted fields before continuing.";
      get(invalid[0]).focus();
      return;
    }
    status.textContent = "Your request is ready to review. All fields are valid. No order was sent.";
  });
}

initializeFavorites();
initializeForm();
