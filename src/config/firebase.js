import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import {
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  deleteUser,
} from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  writeBatch,
  query,
  where,
  orderBy,
  startAt,
  endAt,
  startAfter,
  limit,
  serverTimestamp,
  runTransaction,
  collectionGroup,
} from "firebase/firestore";
import appletConfig from "../../firebase-applet-config.json";

export const firebaseConfig = {
  projectId: appletConfig.projectId || "gen-lang-client-0148267833",
  appId: "1:496148193699:web:4f33725a5d3176e80dba16",
  apiKey: "AIzaSyAzHmpajxhbE4WVAaHbngZzcquhYfJMGrY",
  authDomain: "gen-lang-client-0148267833.firebaseapp.com",
  firestoreDatabaseId:
    appletConfig.databaseId || "ai-studio-e20fe8a3-51eb-4c70-b5e2-be2681714950",
  storageBucket: "gen-lang-client-0148267833.firebasestorage.app",
  messagingSenderId: "496148193699",
  measurementId: "",
};

export const app = initializeApp(firebaseConfig);

// Optional Firebase App Check (Q1-3): activates automatically when VITE_RECAPTCHA_SITE_KEY is configured
const recaptchaSiteKey = (import.meta.env?.VITE_RECAPTCHA_SITE_KEY || "").trim();
if (recaptchaSiteKey) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check initialization skipped:", err?.message || err);
  }
}

export const auth = getAuth(app);

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId,
  );
} catch (err) {
  console.warn("Persistent Firestore cache fallback:", err?.message || err);
  firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}
export const db = firestoreInstance;

// Verify Firestore connection on boot against a non-PII healthcheck doc
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

export function handleFirestoreError(
  error,
  operationType,
  path,
  options = {},
) {
  const errMsg = error instanceof Error ? error.message : String(error);
  const errCode = error && typeof error === "object" && "code" in error ? error.code : null;
  const errInfo = {
    code: errCode,
    error: errMsg,
    authInfo: {
      signedIn: Boolean(auth.currentUser),
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
    operationType,
    path,
  };
  const isPermDenied =
    errCode === "permission-denied" ||
    errMsg.includes("Missing or insufficient permissions") ||
    errMsg.includes("permission_denied") ||
    errMsg.includes("permission-denied");

  if (isPermDenied && !auth.currentUser) {
    // Listener or late request fired right as user signed out — log quietly, no false toast
    console.warn("Firestore listener/op ended after sign-out:", JSON.stringify(errInfo));
    return;
  }

  console.error("Firestore Error:", JSON.stringify(errInfo));
  if (isPermDenied) {
    if (window.showToast) {
      window.showToast(
        "Permission denied for this action. Please sign in again or check Firestore rules.",
        "error",
      );
    }
  } else if (errMsg.includes("does not exist") || errMsg.includes("not-found")) {
    if (window.showToast) {
      window.showToast("Requested record or database not found.", "error");
    }
  } else if (window.showToast) {
    window.showToast(`Sync error (${operationType}): ${errMsg}`, "error");
  }
  if (options?.rethrow) {
    throw new Error(JSON.stringify(errInfo));
  }
}

export {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  reauthenticateWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  deleteUser,
  collection,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  onSnapshot,
  writeBatch,
  query,
  where,
  orderBy,
  startAt,
  endAt,
  startAfter,
  limit,
  serverTimestamp,
  runTransaction,
  collectionGroup,
};
