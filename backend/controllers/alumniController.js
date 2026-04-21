/**
 * controllers/alumniController.js
 * Handles all alumni profile operations against Firestore.
 */

const { db } = require("../config/firebase");
const { v4: uuidv4 } = require("uuid");

const COLLECTION = "alumni";

// ── GET /api/alumni ─────────────────────────────────────────────────────────
// Returns all alumni profiles. Supports ?search= and ?batch= query params.
const getAllAlumni = async (req, res) => {
  try {
    const { search, batch, industry } = req.query;
    let query = db.collection(COLLECTION);

    if (batch) query = query.where("batch", "==", batch);
    if (industry) query = query.where("industry", "==", industry);

    const snapshot = await query.orderBy("createdAt", "desc").get();
    let alumni = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    // Client-side text search (Firestore free tier doesn't support full-text)
    if (search) {
      const q = search.toLowerCase();
      alumni = alumni.filter(
        (a) =>
          a.name?.toLowerCase().includes(q) ||
          a.role?.toLowerCase().includes(q) ||
          a.company?.toLowerCase().includes(q) ||
          a.skills?.some((s) => s.toLowerCase().includes(q))
      );
    }

    res.json({ success: true, count: alumni.length, data: alumni });
  } catch (err) {
    console.error("getAllAlumni error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/alumni/:id ──────────────────────────────────────────────────────
const getAlumniById = async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists)
      return res.status(404).json({ success: false, message: "Alumni not found." });

    res.json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/alumni ─────────────────────────────────────────────────────────
// Create or upsert alumni profile (triggered after Firebase signup)
const createAlumni = async (req, res) => {
  try {
    const { name, role, company, batch, industry, skills, bio, linkedIn, location } =
      req.body;

    const docId = req.user.uid; // Use Firebase UID as Firestore doc ID
    const data = {
      uid: req.user.uid,
      email: req.user.email,
      name: name || req.user.name || "",
      role: role || "",
      company: company || "",
      batch: batch || "",
      industry: industry || "",
      skills: skills || [],
      bio: bio || "",
      linkedIn: linkedIn || "",
      location: location || "",
      avatar: req.user.picture || "",
      connections: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection(COLLECTION).doc(docId).set(data, { merge: true });
    res.status(201).json({ success: true, data: { id: docId, ...data } });
  } catch (err) {
    console.error("createAlumni error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── PUT /api/alumni/:id ──────────────────────────────────────────────────────
const updateAlumni = async (req, res) => {
  try {
    if (req.user.uid !== req.params.id)
      return res.status(403).json({ success: false, message: "Forbidden." });

    const updates = { ...req.body, updatedAt: new Date().toISOString() };
    delete updates.uid;
    delete updates.email;
    delete updates.connections;

    await db.collection(COLLECTION).doc(req.params.id).update(updates);
    res.json({ success: true, message: "Profile updated." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/alumni/:id/connect ─────────────────────────────────────────────
// Toggle connection between the logged-in user and another alumni
const toggleConnect = async (req, res) => {
  try {
    const myId = req.user.uid;
    const theirId = req.params.id;
    if (myId === theirId)
      return res.status(400).json({ success: false, message: "Cannot connect with yourself." });

    const myRef = db.collection(COLLECTION).doc(myId);
    const theirRef = db.collection(COLLECTION).doc(theirId);

    await db.runTransaction(async (t) => {
      const myDoc = await t.get(myRef);
      const theirDoc = await t.get(theirRef);
      if (!myDoc.exists || !theirDoc.exists)
        throw new Error("One or both profiles not found.");

      const myConns = myDoc.data().connections || [];
      const theirConns = theirDoc.data().connections || [];
      const alreadyConnected = myConns.includes(theirId);

      const myUpdated = alreadyConnected
        ? myConns.filter((id) => id !== theirId)
        : [...myConns, theirId];
      const theirUpdated = alreadyConnected
        ? theirConns.filter((id) => id !== myId)
        : [...theirConns, myId];

      t.update(myRef, { connections: myUpdated });
      t.update(theirRef, { connections: theirUpdated });
    });

    res.json({ success: true, message: "Connection updated." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllAlumni, getAlumniById, createAlumni, updateAlumni, toggleConnect };
