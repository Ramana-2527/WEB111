/**
 * config/firebase.js
 * Initialises the Firebase Admin SDK using service-account credentials
 * stored in environment variables (never committed to source control).
 */

const admin = require("firebase-admin");

const serviceAccount = {
  type: "service_account",
  project_id: process.env.FIREBASE_PROJECT_ID,
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  // Newlines are escaped in .env — restore them here
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  });
}

const db = admin.firestore();
const auth = admin.auth();
const bucket = admin.storage().bucket();

// Firestore settings
db.settings({ ignoreUndefinedProperties: true });

module.exports = { admin, db, auth, bucket };
