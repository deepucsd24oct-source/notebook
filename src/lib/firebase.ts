import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(
  app,
  {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  },
  firebaseConfig.firestoreDatabaseId
);

export const auth = getAuth(app);

// Explicitly persist Firebase Auth sessions across page refreshes
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore in restricted storage environments; Firebase falls back automatically
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export {
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  firebaseSignOut,
  updateProfile,
};

export function getFriendlyAuthError(err: unknown, context: 'google' | 'email' = 'google'): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const haystack = `${code} ${rawMessage}`;
  const currentHost =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain';

  if (haystack.includes('auth/unauthorized-domain')) {
    return `Domain "${currentHost}" is not authorized for sign-in yet. Add it in Firebase Console → Authentication → Settings → Authorized domains, then try again.`;
  }
  if (haystack.includes('auth/operation-not-allowed')) {
    if (context === 'google') {
      return 'Google Sign-In is not enabled in Firebase Console. Enable Google under Authentication → Sign-in method.';
    }
    return 'Email/password sign-in is not enabled in Firebase Console. Use Google Sign-In or enable Email/Password under Authentication → Sign-in method.';
  }
  if (haystack.includes('auth/popup-blocked')) {
    return 'The sign-in popup was blocked by your browser. Allow popups for this site and try again.';
  }
  if (haystack.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before completing.';
  }
  if (haystack.includes('auth/cancelled-popup-request')) {
    return 'Sign-in request was cancelled. Please click Sign in with Google again.';
  }
  if (haystack.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google. Check your internet connection and try again.';
  }
  if (haystack.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method.';
  }
  if (haystack.includes('auth/too-many-requests')) {
    return 'Too many sign-in attempts. Please wait a moment and try again.';
  }
  if (haystack.includes('auth/web-storage-unsupported')) {
    return 'Browser storage or cookies appear blocked. Enable cookies/storage and try again.';
  }
  if (haystack.includes('auth/invalid-api-key') || haystack.includes('auth/app-not-authorized')) {
    return 'Firebase configuration rejected this site. Check your API key restrictions and Firebase web app settings.';
  }
  if (haystack.includes('auth/internal-error')) {
    return `Google Sign-In encountered an internal error on "${currentHost}". Verify "${currentHost}" is in Firebase Authorized domains and disable any popup/cookie blockers.`;
  }
  if (haystack.includes('invalid-credential') || haystack.includes('wrong-password')) {
    return 'Incorrect email or password.';
  }
  if (haystack.includes('user-not-found')) {
    return 'No account found with this email address.';
  }
  if (haystack.includes('email-already-in-use')) {
    return 'An account already exists for this email.';
  }
  if (haystack.includes('weak-password')) {
    return 'Password must be at least 6 characters.';
  }
  if (haystack.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  return rawMessage || 'Authentication failed. Please try again.';
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();
