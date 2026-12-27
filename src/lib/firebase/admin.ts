import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";

function getFirebaseAdminConfig() {
  const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  if (!projectId || !clientEmail || !rawPrivateKey) return null;
  return {
    projectId,
    clientEmail,
    privateKey: rawPrivateKey.replace(/\\n/g, "\n"),
  };
}

export function isFirebaseAdminConfigured(): boolean {
  return getFirebaseAdminConfig() !== null;
}

let adminApp: App | null = null;

function getAdminApp(): App | null {
  if (adminApp) return adminApp;
  const config = getFirebaseAdminConfig();
  if (!config) return null;
  adminApp = getApps().length
    ? getApps()[0]
    : initializeApp({ credential: cert(config) });
  return adminApp;
}

export async function verifyFirebaseIdToken(
  token: string
): Promise<DecodedIdToken | null> {
  const app = getAdminApp();
  if (!app || !token) return null;
  try {
    return await getAuth(app).verifyIdToken(token, true);
  } catch {
    return null;
  }
}

export async function createOrGetFirebaseCustomToken(
  uid: string,
  claims?: Record<string, unknown>
): Promise<string | null> {
  const app = getAdminApp();
  if (!app) return null;
  try {
    return await getAuth(app).createCustomToken(uid, {
      role: "authenticated",
      ...claims,
    });
  } catch {
    return null;
  }
}
