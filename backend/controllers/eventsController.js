/**
 * controllers/eventsController.js
 * CRUD operations for alumni events stored in Firestore.
 */

const { db } = require("../config/firebase");
const { v4: uuidv4 } = require("uuid");

const COLLECTION = "events";

// ── GET /api/events ──────────────────────────────────────────────────────────
const getAllEvents = async (req, res) => {
  try {
    const { type } = req.query; // "virtual" | "inperson"
    let query = db.collection(COLLECTION).orderBy("date", "asc");
    if (type) query = query.where("type", "==", type);

    const snapshot = await query.get();
    const events = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

    res.json({ success: true, count: events.length, data: events });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── GET /api/events/:id ──────────────────────────────────────────────────────
const getEventById = async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists)
      return res.status(404).json({ success: false, message: "Event not found." });
    res.json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/events ─────────────────────────────────────────────────────────
const createEvent = async (req, res) => {
  try {
    const { title, description, date, time, location, type, capacity, imageUrl } = req.body;

    if (!title || !date || !type)
      return res.status(400).json({ success: false, message: "title, date, and type are required." });

    const docRef = db.collection(COLLECTION).doc();
    const data = {
      id: docRef.id,
      title,
      description: description || "",
      date,
      time: time || "",
      location: location || "",
      type, // "virtual" | "inperson"
      capacity: capacity || null,
      attendees: [],
      imageUrl: imageUrl || "",
      createdBy: req.user.uid,
      createdAt: new Date().toISOString(),
    };

    await docRef.set(data);
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── POST /api/events/:id/rsvp ─────────────────────────────────────────────────
const toggleRsvp = async (req, res) => {
  try {
    const uid = req.user.uid;
    const ref = db.collection(COLLECTION).doc(req.params.id);

    await db.runTransaction(async (t) => {
      const doc = await t.get(ref);
      if (!doc.exists) throw new Error("Event not found.");

      const attendees = doc.data().attendees || [];
      const capacity = doc.data().capacity;
      const isRsvped = attendees.includes(uid);

      if (!isRsvped && capacity && attendees.length >= capacity)
        throw new Error("Event is at full capacity.");

      const updated = isRsvped
        ? attendees.filter((id) => id !== uid)
        : [...attendees, uid];

      t.update(ref, { attendees: updated });
    });

    res.json({ success: true, message: "RSVP updated." });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// ── DELETE /api/events/:id ────────────────────────────────────────────────────
const deleteEvent = async (req, res) => {
  try {
    const doc = await db.collection(COLLECTION).doc(req.params.id).get();
    if (!doc.exists)
      return res.status(404).json({ success: false, message: "Event not found." });
    if (doc.data().createdBy !== req.user.uid)
      return res.status(403).json({ success: false, message: "Forbidden." });

    await db.collection(COLLECTION).doc(req.params.id).delete();
    res.json({ success: true, message: "Event deleted." });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getAllEvents, getEventById, createEvent, toggleRsvp, deleteEvent };
