/**
 * routes/events.js
 */

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getAllEvents,
  getEventById,
  createEvent,
  toggleRsvp,
  deleteEvent,
} = require("../controllers/eventsController");

router.get("/", protect, getAllEvents);
router.get("/:id", protect, getEventById);
router.post("/", protect, createEvent);
router.post("/:id/rsvp", protect, toggleRsvp);
router.delete("/:id", protect, deleteEvent);

module.exports = router;
