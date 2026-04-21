/**
 * routes/jobs.js
 */

const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getAllJobs,
  getJobById,
  createJob,
  applyToJob,
  deleteJob,
} = require("../controllers/jobsController");

router.get("/", protect, getAllJobs);
router.get("/:id", protect, getJobById);
router.post("/", protect, createJob);
router.post("/:id/apply", protect, applyToJob);
router.delete("/:id", protect, deleteJob);

module.exports = router;
