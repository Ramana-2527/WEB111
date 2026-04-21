/**
 * js/app.js
 * Main application logic for dashboard.html.
 * Handles page routing, data fetching from backend, and UI rendering.
 */

import { firebaseAuth, onAuthStateChanged, signOut } from "./config.js";
import { api } from "./api.js";

// ── Auth guard ────────────────────────────────────────────────────────────────
onAuthStateChanged(firebaseAuth, (user) => {
  if (!user) {
    window.location.href = "../index.html";
  } else {
    initApp(user);
  }
});

let currentUser = null;

async function initApp(user) {
  currentUser = user;
  document.getElementById("user-name").textContent =
    user.displayName || user.email.split("@")[0];
  document.getElementById("user-avatar").textContent = (
    user.displayName || user.email
  )[0].toUpperCase();

  // Load the default page
  navigateTo("dashboard");
}

// ── Navigation ────────────────────────────────────────────────────────────────
window.navigateTo = function (page) {
  document.querySelectorAll(".nav-item").forEach((n) =>
    n.classList.toggle("active", n.dataset.page === page)
  );
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  document.getElementById(`page-${page}`).classList.add("active");

  const loaders = {
    dashboard: loadDashboard,
    network: loadNetwork,
    events: loadEvents,
    jobs: loadJobs,
  };
  if (loaders[page]) loaders[page]();
};

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
async function loadDashboard() {
  const container = document.getElementById("dash-content");
  container.innerHTML = spinner();
  try {
    const { data } = await api.dashboard.get();
    const { stats, upcomingEvents, suggestions, recentJobs } = data;

    container.innerHTML = `
      <div class="stats-row">
        <div class="stat-card"><div class="stat-num">${stats.connections}</div><div class="stat-label">Connections</div></div>
        <div class="stat-card"><div class="stat-num">${stats.upcomingEvents}</div><div class="stat-label">Upcoming Events</div></div>
        <div class="stat-card"><div class="stat-num">${stats.jobsApplied}</div><div class="stat-label">Jobs Applied</div></div>
      </div>

      <div class="dash-two-col">
        <div>
          <div class="section-label">Upcoming Events</div>
          ${upcomingEvents.length
            ? upcomingEvents
                .map(
                  (e) => `
                <div class="list-item">
                  <div class="list-icon event-icon">${e.type === "virtual" ? "🖥" : "📍"}</div>
                  <div>
                    <div class="list-title">${e.title}</div>
                    <div class="list-sub">${e.date} · ${e.location || "Online"}</div>
                  </div>
                </div>`
                )
                .join("")
            : `<div class="empty-state">No upcoming events. <a onclick="navigateTo('events')">Browse events →</a></div>`}
        </div>

        <div>
          <div class="section-label">Suggested Connections</div>
          ${suggestions.length
            ? suggestions
                .map(
                  (a) => `
                <div class="list-item">
                  <div class="list-icon avatar-sm">${initials(a.name)}</div>
                  <div style="flex:1">
                    <div class="list-title">${a.name}</div>
                    <div class="list-sub">${a.role} · ${a.company}</div>
                  </div>
                  <button class="btn-sm" onclick="connectAlumni('${a.uid}', this)">Connect</button>
                </div>`
                )
                .join("")
            : `<div class="empty-state">No suggestions yet.</div>`}
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = errorBox(err.message);
  }
}

// ── NETWORK ───────────────────────────────────────────────────────────────────
async function loadNetwork(search = "") {
  const grid = document.getElementById("alumni-grid");
  grid.innerHTML = spinner();
  try {
    const params = search ? { search } : {};
    const { data } = await api.alumni.getAll(params);
    grid.innerHTML = data.length
      ? data.map(alumniCard).join("")
      : `<div class="empty-state col-span">No alumni found.</div>`;
  } catch (err) {
    grid.innerHTML = errorBox(err.message);
  }
}

function alumniCard(a) {
  const isMe = a.uid === currentUser?.uid;
  return `
    <div class="alumni-card">
      <div class="avatar-lg">${initials(a.name)}</div>
      <div class="alumni-name">${a.name}</div>
      <div class="alumni-role">${a.role || "—"} · ${a.company || "—"}</div>
      <div class="alumni-batch">Batch of ${a.batch || "N/A"}</div>
      <div class="tag-row">${(a.skills || []).slice(0, 3).map((s) => `<span class="tag">${s}</span>`).join("")}</div>
      ${
        !isMe
          ? `<button class="connect-btn" id="conn-${a.uid}" onclick="connectAlumni('${a.uid}', this)">
              + Connect
            </button>`
          : `<div style="font-size:12px;color:var(--muted);margin-top:12px">Your profile</div>`
      }
    </div>`;
}

window.connectAlumni = async function (uid, btn) {
  btn.disabled = true;
  try {
    await api.alumni.connect(uid);
    const connected = btn.textContent.includes("Connect") && !btn.textContent.includes("✓");
    btn.textContent = connected ? "✓ Connected" : "+ Connect";
    btn.classList.toggle("connected", connected);
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
  }
};

// ── EVENTS ────────────────────────────────────────────────────────────────────
async function loadEvents(typeFilter = "") {
  const list = document.getElementById("events-list");
  list.innerHTML = spinner();
  try {
    const params = typeFilter ? { type: typeFilter } : {};
    const { data } = await api.events.getAll(params);
    list.innerHTML = data.length ? data.map(eventCard).join("") : `<div class="empty-state">No events found.</div>`;
  } catch (err) {
    list.innerHTML = errorBox(err.message);
  }
}

function eventCard(e) {
  const d = new Date(e.date);
  const month = d.toLocaleString("default", { month: "short" }).toUpperCase();
  const day = d.getDate();
  const attending = e.attendees?.includes(currentUser?.uid);
  return `
    <div class="event-card">
      <div class="event-date"><div class="ev-month">${month}</div><div class="ev-day">${day}</div></div>
      <div class="event-info">
        <div class="event-title">${e.title}</div>
        <div class="event-meta">${e.location || "Online"} · ${e.time || ""} · ${e.attendees?.length || 0} attending</div>
        ${e.description ? `<div class="event-desc">${e.description}</div>` : ""}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;flex-shrink:0">
        <span class="badge ${e.type === "virtual" ? "badge-teal" : "badge-gold"}">${e.type === "virtual" ? "Virtual" : "In-person"}</span>
        <button class="btn-sm ${attending ? "btn-active" : ""}" onclick="rsvpEvent('${e.id}', this)">
          ${attending ? "✓ Going" : "RSVP"}
        </button>
      </div>
    </div>`;
}

window.rsvpEvent = async function (id, btn) {
  btn.disabled = true;
  try {
    await api.events.rsvp(id);
    const wasGoing = btn.textContent.includes("Going");
    btn.textContent = wasGoing ? "RSVP" : "✓ Going";
    btn.classList.toggle("btn-active", !wasGoing);
  } catch (err) {
    alert(err.message);
  } finally {
    btn.disabled = false;
  }
};

// ── JOBS ──────────────────────────────────────────────────────────────────────
async function loadJobs(search = "") {
  const list = document.getElementById("jobs-list");
  list.innerHTML = spinner();
  try {
    const params = search ? { search } : {};
    const { data } = await api.jobs.getAll(params);
    list.innerHTML = data.length ? data.map(jobCard).join("") : `<div class="empty-state">No jobs found.</div>`;
  } catch (err) {
    list.innerHTML = errorBox(err.message);
  }
}

function jobCard(j) {
  const applied = j.applicants?.includes(currentUser?.uid);
  return `
    <div class="job-card">
      <div class="job-logo">${j.company?.[0] || "?"}</div>
      <div class="job-details">
        <div class="job-title">${j.title}</div>
        <div class="job-company">${j.company} · ${j.location} · ${j.type}</div>
        ${j.salary ? `<div class="job-salary">${j.salary}</div>` : ""}
        <div class="tag-row" style="margin-top:8px">${(j.tags || []).map((t) => `<span class="tag">${t}</span>`).join("")}</div>
      </div>
      <button class="btn-sm ${applied ? "btn-active" : ""}" onclick="applyJob('${j.id}', this)">
        ${applied ? "✓ Applied" : "Apply"}
      </button>
    </div>`;
}

window.applyJob = async function (id, btn) {
  btn.disabled = true;
  try {
    await api.jobs.apply(id);
    btn.textContent = "✓ Applied";
    btn.classList.add("btn-active");
  } catch (err) {
    alert(err.message);
    btn.disabled = false;
  }
};

// ── POST JOB FORM ─────────────────────────────────────────────────────────────
window.togglePostJob = function () {
  document.getElementById("post-job-form").classList.toggle("hidden");
};

window.submitJob = async function () {
  const form = {
    title: v("job-title"),
    company: v("job-company"),
    location: v("job-location"),
    type: v("job-type"),
    salary: v("job-salary"),
    tags: v("job-tags").split(",").map((t) => t.trim()).filter(Boolean),
    description: v("job-desc"),
  };
  if (!form.title || !form.company) return alert("Title and company are required.");
  try {
    await api.jobs.create(form);
    document.getElementById("post-job-form").classList.add("hidden");
    loadJobs();
  } catch (err) {
    alert(err.message);
  }
};

// ── Post Event form ───────────────────────────────────────────────────────────
window.togglePostEvent = function () {
  document.getElementById("post-event-form").classList.toggle("hidden");
};

window.submitEvent = async function () {
  const form = {
    title: v("ev-title"),
    date: v("ev-date"),
    time: v("ev-time"),
    location: v("ev-location"),
    type: v("ev-type"),
    description: v("ev-desc"),
    capacity: parseInt(v("ev-capacity")) || null,
  };
  if (!form.title || !form.date) return alert("Title and date are required.");
  try {
    await api.events.create(form);
    document.getElementById("post-event-form").classList.add("hidden");
    loadEvents();
  } catch (err) {
    alert(err.message);
  }
};

// ── Sign Out ──────────────────────────────────────────────────────────────────
window.handleSignOut = async function () {
  await signOut(firebaseAuth);
  window.location.href = "../index.html";
};

// ── Search handlers ───────────────────────────────────────────────────────────
window.handleNetworkSearch = (e) => {
  if (e.key === "Enter") loadNetwork(e.target.value);
};
window.handleJobSearch = (e) => {
  if (e.key === "Enter") loadJobs(e.target.value);
};
window.filterEvents = (type) => {
  document.querySelectorAll(".filter-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.type === type)
  );
  loadEvents(type === "all" ? "" : type);
};

// ── Utilities ─────────────────────────────────────────────────────────────────
function v(id) { return document.getElementById(id)?.value?.trim() || ""; }
function initials(name) { return (name || "?").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase(); }
function spinner() { return `<div class="spinner-wrap"><div class="spinner"></div></div>`; }
function errorBox(msg) { return `<div class="error-box">⚠ ${msg}</div>`; }
