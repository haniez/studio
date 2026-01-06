
import admin from "firebase-admin";

// This check prevents the app from crashing if the env variables are missing.
if (!admin.apps.length) {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          project_id: process.env.FIREBASE_PROJECT_ID,
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
        }),
      });
    } catch (error: any) {
      console.error("Firebase Admin initialization error:", error.message);
    }
  } else {
    console.warn(
      "[SERVER] Firebase Admin credentials not found in .env. Server-side functionality will be disabled. " +
      "If you have recently updated your .env file, you may need to fully stop and restart the development server."
    );
  }
}

export const adminDb = admin.apps.length ? admin.firestore() : null;
