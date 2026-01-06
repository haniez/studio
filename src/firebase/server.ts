import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { credential } from 'firebase-admin';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  const apps = getApps();
  if (!apps.length) {
    // When running in a Google Cloud environment, the GOOGLE_APPLICATION_CREDENTIALS
    // environment variable is automatically set. The SDK uses this to authenticate.
    // In a local development environment, you would need to set this environment
    // variable yourself to point to your service account key file.
    //
    // For Firebase App Hosting, this is handled for you.
    const app = initializeApp({
      credential: credential.applicationDefault(),
    });
    return getSdks(app);
  }

  // If already initialized, return the SDKs with the already initialized App
  const app = getApp();
  return getSdks(app);
}

export function getSdks(app: FirebaseApp) {
  return {
    app,
    firestore: getFirestore(app)
  };
}
