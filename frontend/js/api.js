/**
 * js/api.js
 * Centralised API helper. Automatically attaches the Firebase ID token
 * to every request so the backend can verify the caller.
 */

import { firebaseAuth, API_BASE } from "./config.js";

/**
 * Makes an authenticated request to the AlumniCloud backend.
 * @param {string} endpoint  - e.g. "/alumni" or "/events/abc123/rsvp"
 * @param {object} options   - fetch options (method, body, etc.)
 * @returns {Promise<object>} parsed JSON response
 */
async function apiRequest(endpoint, options = {}) {
  const user = firebaseAuth.currentUser;
  if (!user) throw new Error("Not authenticated.");

  const token = await user.getIdToken();

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "API error");
  return data;
}

// ── Alumni ────────────────────────────────────────────────────────────────────
export const api = {
  alumni: {
    getAll: (params = {}) =>
      apiRequest("/alumni?" + new URLSearchParams(params)),
    getById: (id) => apiRequest(`/alumni/${id}`),
    create: (body) => apiRequest("/alumni", { method: "POST", body }),
    update: (id, body) => apiRequest(`/alumni/${id}`, { method: "PUT", body }),
    connect: (id) => apiRequest(`/alumni/${id}/connect`, { method: "POST" }),
  },

  events: {
    getAll: (params = {}) =>
      apiRequest("/events?" + new URLSearchParams(params)),
    getById: (id) => apiRequest(`/events/${id}`),
    create: (body) => apiRequest("/events", { method: "POST", body }),
    rsvp: (id) => apiRequest(`/events/${id}/rsvp`, { method: "POST" }),
    delete: (id) => apiRequest(`/events/${id}`, { method: "DELETE" }),
  },

  jobs: {
    getAll: (params = {}) =>
      apiRequest("/jobs?" + new URLSearchParams(params)),
    getById: (id) => apiRequest(`/jobs/${id}`),
    create: (body) => apiRequest("/jobs", { method: "POST", body }),
    apply: (id) => apiRequest(`/jobs/${id}/apply`, { method: "POST" }),
    delete: (id) => apiRequest(`/jobs/${id}`, { method: "DELETE" }),
  },

  dashboard: {
    get: () => apiRequest("/dashboard"),
  },
};
