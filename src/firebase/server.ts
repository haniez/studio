
import 'dotenv/config';
import admin from "firebase-admin";

// Check if the required Firebase Admin credentials are in the environment.
const hasFirebaseAdminCredentials =
  process.env.FIREBASE_PROJECT_ID &&
  process.env.FIREBASE_CLIENT_EMAIL &&
  process.env.FIREBASE_PRIVATE_KEY;

// Only initialize the app if it hasn't been initialized and credentials are present.
if (!admin.apps.length) {
  if (hasFirebaseAdminCredentials) {
    try {
      admin.initializeApp({
        credential: admin.credential.cert({
          project_id: process.env.FIREBASE_PROJECT_ID,
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          // Important: The private key needs to have newlines properly formatted.
          private_key: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
        }),
      });
    } catch (error: any) {
       console.error("Firebase Admin initialization error:", error.message);
       // This can happen if credentials are malformed (e.g., bad private key).
    }
  } else {
    // This warning is critical for debugging.
    console.warn(
      "[SERVER] Firebase Admin credentials not found in .env. Server-side functionality will be disabled. " +
      "If you have recently updated your .env file, you may need to fully stop and restart the development server " +
      "to clear a potential caching issue with Next.js/Turbopack."
    );
  }
}

// Export the adminDb instance only if the app was successfully initialized.
// This prevents downstream code from crashing if initialization fails.
export const adminDb = admin.apps.length ? admin.firestore() : null;
