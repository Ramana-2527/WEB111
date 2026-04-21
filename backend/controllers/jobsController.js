/**
 * controllers/jobsController.js
 * CRUD operations for job listings in Firestore.
 */

const { db } = require("../config/firebase");

const COLLECTION = "jobs";

// ── GET /api/jobs ─────────────────────────────────────────────────────────────
const getAllJobs = async (req, res) => {
  try {
    const { type, industry, search } = req.query;
    let query = db.collection(COLLECTION).orderBy("postedAt", "desc");

    if (type) query = query.where("type", "==", type);
    if (industry) query = query.where("industry", "==", industry);

    const snapshot = await query.get();
    let jobs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    if (search) {
      const q = search.toLowerCase();
      jobs = jobs.filter(
        (j) =>
          j.title?.toLowerCase().includes(q) ||
          j.company?.toLowerCase().includes(q) ||
          j.tags?.some((t) => t.toLowerCase().includes(q))
      );
    }

    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/jobs/:id ─────────────────────────────────────────────────────────
const getJobById = async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists)
      return res.status(404).json({ success: false, message: "Job not found." });
    res.json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/jobs ────────────────────────────────────────────────────────────
const createJob = async (req, res) => {
  try {
    const { title, company, location, type, industry, salary, description, tags, applyUrl } =
      req.body;

    if (!title || !company || !type)
      return res
        .status(400)
        .json({ success: false, message: "title, company, and type are required." });

    const docRef = db.collection(COLLECTION).doc();
    const data = {
      id: docRef.id,
      title,
      company,
      location: location || "Remote",
      type, // "full-time" | "part-time" | "contract" | "internship"
      industry: industry || "",
      salary: salary || "",
      description: description || "",
      tags: tags || [],
      applyUrl: applyUrl || "",
      postedBy: req.user.uid,
      postedByName: req.user.name || req.user.email,
      applicants: [],
      postedAt: new Date().toISOString(),
    };

    await docRef.set(data);
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/jobs/:id/apply ──────────────────────────────────────────────────
const applyToJob = async (req, res) => {
  try {
    const uid = req.user.uid;
    const ref = db.collection(COLLECTION).doc(req.params.id);

    await db.runTransaction(async (t) => {
      const doc = await t.get(ref);
      if (!doc.exists) throw new Error("Job not found.");

      const applicants = doc.data().applicants || [];
      if (applicants.includes(uid)) throw new Error("Already applied.");

      t.update(ref, { applicants: [...applicants, uid] });
    });

    res.json({ success: true, message: "Application recorded." });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── DELETE /api/jobs/:id ──────────────────────────────────────────────────────
const deleteJob = async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists)
      return res.status(404).json({ success: false, message: "Job not found." });
    if (doc.data().postedBy !== req.user.uid)
      return res.status(403).json({ success: false, message: "Forbidden." });

    await db.collection(COLLECTION).doc(req.params.id).delete();
    res.json({ success: true, message: "Job deleted." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllJobs, getJobById, createJob, applyToJob, deleteJob };
