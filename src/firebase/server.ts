
import 'dotenv/config';
import admin from "firebase-admin";

const hasFirebaseAdminCredentials =
  process.env.FIREBASE_PROJECT_ID &&
  process.env.FIREBASE_CLIENT_EMAIL &&
  process.env.FIREBASE_PRIVATE_KEY;


if (!admin.apps.length) {
  if (hasFirebaseAdminCredentials) {
      admin.initializeApp({
        credential: admin.credential.cert({
          project_id: process.env.FIREBASE_PROJECT_ID,
          client_email: process.env.FIREBASE_CLIENT_EMAIL,
          private_key: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
        }),
      });
  } else {
    console.warn("[SERVER] Firebase Admin credentials not found in .env. Server-side Firebase functionality will be disabled.");
  }
}

export const adminDb = admin.apps.length ? admin.firestore() : null;
