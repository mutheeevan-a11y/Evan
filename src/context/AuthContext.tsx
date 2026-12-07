import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  readOfflineQueue,
  syncQueuedMembersToCloud,
} from '../lib/offlineQueue';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OfflineQueuedMember,
  UserPrivateInfo,
  UserProfile,
} from '../types/party';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  authReady: boolean;
  profileLoading: boolean;
  authError: string | null;
  browserOnline: boolean;
  fieldOfflineMode: boolean;
  effectiveOnline: boolean;
  setFieldOfflineMode: (value: boolean) => void;
  offlineQueue: OfflineQueuedMember[];
  refreshOfflineQueue: () => void;
  syncingQueue: boolean;
  lastSyncMessage: string | null;
  triggerSyncNow: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [hasAdminGrant, setHasAdminGrant] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [fieldOfflineMode, setFieldOfflineMode] = useState<boolean>(false);
  const effectiveOnline = browserOnline && !fieldOfflineMode;

  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedMember[]>([]);
  const [syncingQueue, setSyncingQueue] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  const refreshOfflineQueue = useCallback(() => {
    setOfflineQueue(readOfflineQueue(user?.uid));
  }, [user?.uid]);

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setProfile(null);
        setPrivateInfo(null);
        setHasAdminGrant(false);
        setProfileLoading(false);
        setAuthReady(true);
        return;
      }

      setProfileLoading(true);
      try {
        const uid = firebaseUser.uid;
        const isBootstrap =
          firebaseUser.emailVerified &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

        // Check admin grant doc
        const adminRef = doc(db, 'admins', uid);
        const adminSnap = await getDoc(adminRef);
        let adminExists = adminSnap.exists();

        if (!adminExists && isBootstrap) {
          const batch = writeBatch(db);
          batch.set(adminRef, {
            uid,
            grantedBy: uid,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
          adminExists = true;
        }
        setHasAdminGrant(adminExists);

        // Ensure user profile and private info exist
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          const batch = writeBatch(db);
          const safeName = (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Party Agent')
            .trim()
            .slice(0, 100);

          batch.set(userRef, {
            uid,
            displayName: safeName.length >= 2 ? safeName : 'Party Agent',
            role: adminExists || isBootstrap ? 'admin' : 'agent',
            assignedCounty: 'Nairobi',
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'users', uid, 'private', 'info'), {
            uid,
            email: (firebaseUser.email || 'agent@lindamwananchi.org').slice(0, 160),
            phone: '',
            nationalId: '',
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        }
      } catch (error) {
        console.error('Error initializing user profile:', error);
        setAuthError(
          error instanceof Error ? error.message : 'Unable to initialize your membership account.'
        );
      } finally {
        setProfileLoading(false);
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Live subscription to own profile and private info once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubPrivate = onSnapshot(
      doc(db, 'users', uid, 'private', 'info'),
      (snap) => {
        if (snap.exists()) {
          setPrivateInfo(snap.data() as UserPrivateInfo);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`);
      }
    );

    const unsubAdmin = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        setHasAdminGrant(snap.exists());
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
      }
    );

    return () => {
      unsubProfile();
      unsubPrivate();
      unsubAdmin();
    };
  }, [authReady, user]);

  useEffect(() => {
    refreshOfflineQueue();
  }, [refreshOfflineQueue]);

  const isAdmin = Boolean(
    user?.emailVerified &&
      (user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() ||
        hasAdminGrant ||
        profile?.role === 'admin')
  );

  const triggerSyncNow = useCallback(async () => {
    if (!user || !effectiveOnline || syncingQueue) return;
    const pending = readOfflineQueue(user.uid);
    if (pending.length === 0) return;

    setSyncingQueue(true);
    setLastSyncMessage(null);
    try {
      const { syncedCount, failedCount } = await syncQueuedMembersToCloud(
        user.uid,
        profile?.displayName || user.displayName || 'Field Agent'
      );
      refreshOfflineQueue();
      if (failedCount === 0) {
        setLastSyncMessage(`Synced ${syncedCount} offline record${syncedCount === 1 ? '' : 's'} to cloud.`);
      } else {
        setLastSyncMessage(`Synced ${syncedCount}; ${failedCount} failed validation or permissions.`);
      }
    } finally {
      setSyncingQueue(false);
    }
  }, [user, effectiveOnline, syncingQueue, profile?.displayName, refreshOfflineQueue]);

  // Auto-sync when coming back online
  useEffect(() => {
    if (authReady && user && effectiveOnline && profile?.status === 'active') {
      const pending = readOfflineQueue(user.uid);
      if (pending.length > 0) {
        void triggerSyncNow();
      }
    }
  }, [authReady, user, effectiveOnline, profile?.status, triggerSyncNow]);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Google Sign-In failed.');
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        privateInfo,
        isAdmin,
        authReady,
        profileLoading,
        authError,
        browserOnline,
        fieldOfflineMode,
        effectiveOnline,
        setFieldOfflineMode,
        offlineQueue,
        refreshOfflineQueue,
        syncingQueue,
        lastSyncMessage,
        triggerSyncNow,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
