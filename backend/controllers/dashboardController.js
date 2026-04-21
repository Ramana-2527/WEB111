/**
 * controllers/dashboardController.js
 * Aggregates stats for the logged-in user's dashboard.
 */

const { db } = require("../config/firebase");

const getDashboard = async (req, res) => {
  try {
    const uid = req.user.uid;

    // Run all Firestore reads in parallel
    const [profileDoc, eventsSnap, jobsSnap] = await Promise.all([
      db.collection("alumni").doc(uid).get(),
      db.collection("events").orderBy("date", "asc").get(),
      db.collection("jobs").orderBy("postedAt", "desc").limit(20).get(),
    ]);

    const profile = profileDoc.exists ? profileDoc.data() : {};
    const connections = profile.connections?.length || 0;

    const now = new Date().toISOString().split("T")[0];

    // Events the user has RSVP'd to (upcoming)
    const allEvents = eventsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const myEvents = allEvents.filter(
      (e) => e.attendees?.includes(uid) && e.date >= now
    );

    // Jobs the user has applied to
    const allJobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const appliedJobs = allJobs.filter((j) => j.applicants?.includes(uid));

    // Suggested alumni (not yet connected, same industry)
    const alumniSnap = await db
      .collection("alumni")
      .where("industry", "==", profile.industry || "")
      .limit(6)
      .get();
    const suggestions = alumniSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((a) => a.uid !== uid && !profile.connections?.includes(a.uid));

    res.json({
      success: true,
      data: {
        profile,
        stats: {
          connections,
          upcomingEvents: myEvents.length,
          jobsApplied: appliedJobs.length,
        },
        upcomingEvents: myEvents.slice(0, 3),
        suggestions: suggestions.slice(0, 4),
        recentJobs: allJobs.slice(0, 5),
      },
    });
  } catch (err) {
    console.error("getDashboard error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = { getDashboard };
