
import admin from "firebase-admin";

let adminDb: admin.firestore.Firestore | null = null;

export function getAdminDb() {
  if (adminDb) {
    return adminDb;
  }

  // Check if the app is already initialized to avoid errors.
  if (!admin.apps.length) {
    // Only attempt to initialize if the required environment variables are present.
    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
      try {
        admin.initializeApp({
          credential: admin.credential.cert({
            project_id: process.env.FIREBASE_PROJECT_ID,
            client_email: process.env.FIREBASE_CLIENT_EMAIL,
            private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
          }),
        });
        adminDb = admin.firestore();
      } catch (error: any) {
        console.error("Firebase Admin initialization error:", error.message);
        // Initialization failed, adminDb remains null.
      }
    } else {
       console.warn(
        "[SERVER] Firebase Admin credentials not found in .env. Server-side functionality will be disabled."
      );
    }
  } else {
    // App is already initialized, just get the firestore instance.
    adminDb = admin.firestore();
  }
  
  return adminDb;
}
