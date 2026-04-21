/**
 * js/auth.js
 * Handles Firebase Authentication — sign in, register, Google OAuth, sign out.
 * Used by index.html (login page).
 */

import {
  firebaseAuth,
  googleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  onAuthStateChanged,
} from "./config.js";
import { api } from "./api.js";

// Redirect authenticated users straight to the app
onAuthStateChanged(firebaseAuth, (user) => {
  if (user) window.location.href = "pages/dashboard.html";
});

// ── Tab switching ─────────────────────────────────────────────────────────────
document.querySelectorAll(".auth-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".auth-tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const target = tab.dataset.tab;
    document.querySelectorAll(".auth-form").forEach((f) => f.classList.remove("active"));
    document.getElementById(`form-${target}`).classList.add("active");
    clearError();
  });
});

// ── Email / Password Sign In ──────────────────────────────────────────────────
document.getElementById("btn-signin").addEventListener("click", async () => {
  const email = document.getElementById("signin-email").value.trim();
  const password = document.getElementById("signin-password").value;
  if (!email || !password) return showError("Please fill in all fields.");

  setLoading("btn-signin", true);
  try {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
    // onAuthStateChanged will redirect
  } catch (err) {
    showError(friendlyError(err.code));
  } finally {
    setLoading("btn-signin", false);
  }
});

// ── Email / Password Register ─────────────────────────────────────────────────
document.getElementById("btn-register").addEventListener("click", async () => {
  const name = document.getElementById("reg-name").value.trim();
  const email = document.getElementById("reg-email").value.trim();
  const password = document.getElementById("reg-password").value;
  const batch = document.getElementById("reg-batch").value.trim();

  if (!name || !email || !password || !batch)
    return showError("Please fill in all fields.");
  if (password.length < 6)
    return showError("Password must be at least 6 characters.");

  setLoading("btn-register", true);
  try {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    // Create Firestore profile immediately after signup
    await api.alumni.create({ name, batch });
    // onAuthStateChanged will redirect
  } catch (err) {
    showError(friendlyError(err.code));
  } finally {
    setLoading("btn-register", false);
  }
});

// ── Google Sign In ────────────────────────────────────────────────────────────
document.getElementById("btn-google").addEventListener("click", async () => {
  try {
    await signInWithPopup(firebaseAuth, googleProvider);
    // Upsert Firestore profile (harmless if already exists)
    await api.alumni.create({});
  } catch (err) {
    if (err.code !== "auth/popup-closed-by-user") showError(friendlyError(err.code));
  }
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function showError(msg) {
  const el = document.getElementById("auth-error");
  el.textContent = msg;
  el.style.display = "block";
}
function clearError() {
  const el = document.getElementById("auth-error");
  el.textContent = "";
  el.style.display = "none";
}
function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  btn.disabled = loading;
  btn.textContent = loading ? "Please wait…" : btn.dataset.label;
}
function friendlyError(code) {
  const map = {
    "auth/user-not-found": "No account with that email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "Email already registered.",
    "auth/invalid-email": "Invalid email address.",
    "auth/too-many-requests": "Too many attempts. Try again later.",
    "auth/network-request-failed": "Network error. Check your connection.",
  };
  return map[code] || "Something went wrong. Please try again.";
}
