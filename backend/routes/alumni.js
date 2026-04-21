/**
 * routes/alumni.js
 */

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getAllAlumni,
  getAlumniById,
  createAlumni,
  updateAlumni,
  toggleConnect,
} = require("../controllers/alumniController");

// Public: browse directory
router.get("/", protect, getAllAlumni);
router.get("/:id", protect, getAlumniById);

// Authenticated: profile management
router.post("/", protect, createAlumni);
router.put("/:id", protect, updateAlumni);
router.post("/:id/connect", protect, toggleConnect);

module.exports = router;
