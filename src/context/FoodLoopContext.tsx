import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  SAMPLE_ANIMAL_SHELTERS,
  SAMPLE_DONATIONS,
  SAMPLE_EVENTS,
  SAMPLE_FRIDGES,
  SAMPLE_FRIDGE_ITEMS,
  SAMPLE_LEADERBOARD,
  SAMPLE_REPORTS,
  SAMPLE_TRACKING_EVENTS,
} from '../data/sampleData';
import type {
  AnimalShelter,
  AppNotification,
  CommunityFridge,
  DonationStatus,
  EventRescue,
  FoodDonation,
  FoodRequest,
  FridgeInventoryItem,
  PageRoute,
  SafetyReport,
  TrackingEvent,
  TrackingStage,
  UserPrivate,
  UserPublic,
  UserRole,
} from '../types/foodloop';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface FoodLoopContextValue {
  route: PageRoute;
  setRoute: (route: PageRoute) => void;
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  profile: UserPublic | null;
  privateProfile: UserPrivate | null;
  isAdmin: boolean;
  previewRole: UserRole;
  setPreviewRole: (role: UserRole) => void;
  activeRole: UserRole;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  saveProfileSetup: (data: {
    displayName: string;
    role: UserRole;
    organizationName?: string;
    city?: string;
    phone?: string;
    address?: string;
  }) => Promise<void>;
  donations: FoodDonation[];
  requests: FoodRequest[];
  fridges: CommunityFridge[];
  fridgeItemsByFridge: Record<string, FridgeInventoryItem[]>;
  events: EventRescue[];
  animalShelters: AnimalShelter[];
  leaderboard: UserPublic[];
  reports: SafetyReport[];
  notifications: AppNotification[];
  trackingByCode: Record<string, TrackingEvent[]>;
  loadingData: boolean;
  selectedTrackingId: string;
  setSelectedTrackingId: (id: string) => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  createDonation: (
    payload: Omit<
      FoodDonation,
      'id' | 'donorUid' | 'donorName' | 'status' | 'trackingId' | 'createdAt' | 'updatedAt' | 'isDemoSample'
    >
  ) => Promise<FoodDonation | null>;
  updateDonationStatus: (
    donationId: string,
    nextStatus: DonationStatus,
    extra?: { proofNote?: string; receiverName?: string; volunteerName?: string }
  ) => Promise<void>;
  cancelDonation: (donationId: string) => Promise<void>;
  requestDonation: (payload: {
    donation: FoodDonation;
    requestedServings: number;
    isAnonymousRequest: boolean;
    notes: string;
  }) => Promise<void>;
  respondToRequest: (requestId: string, decision: 'Accepted' | 'Rejected') => Promise<void>;
  addFridgeItem: (
    fridgeId: string,
    item: Omit<FridgeInventoryItem, 'id' | 'fridgeId' | 'addedByUid' | 'status' | 'createdAt'>
  ) => Promise<void>;
  claimFridgeItem: (fridgeId: string, itemId: string) => Promise<void>;
  createEventRescue: (
    payload: Omit<EventRescue, 'id' | 'organizerUid' | 'organizerName' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  assignEventTeam: (eventId: string, ngoName: string, volunteerName: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  submitReport: (payload: {
    targetType: 'donation' | 'user' | 'fridge';
    targetId: string;
    reason: string;
    details: string;
  }) => Promise<void>;
  adminVerifyUser: (uid: string, verified: boolean) => Promise<void>;
  adminSuspendUser: (uid: string, suspended: boolean) => Promise<void>;
  adminResolveReport: (reportId: string, status: 'Resolved' | 'Dismissed') => Promise<void>;
}

const FoodLoopContext = createContext<FoodLoopContextValue | null>(null);

export function FoodLoopProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<PageRoute>('home');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserPublic | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivate | null>(null);
  const [previewRole, setPreviewRole] = useState<UserRole>('donor_restaurant');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [liveDonations, setLiveDonations] = useState<FoodDonation[]>([]);
  const [liveRequests, setLiveRequests] = useState<FoodRequest[]>([]);
  const [liveFridges, setLiveFridges] = useState<CommunityFridge[]>([]);
  const [liveFridgeItems, setLiveFridgeItems] = useState<Record<string, FridgeInventoryItem[]>>({});
  const [liveEvents, setLiveEvents] = useState<EventRescue[]>([]);
  const [liveShelters, setLiveShelters] = useState<AnimalShelter[]>([]);
  const [liveUsers, setLiveUsers] = useState<UserPublic[]>([]);
  const [liveReports, setLiveReports] = useState<SafetyReport[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [liveTrackingByCode, setLiveTrackingByCode] = useState<Record<string, TrackingEvent[]>>({});
  const [selectedTrackingId, setSelectedTrackingId] = useState('FL-2026-841');
  const [loadingData, setLoadingData] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Local state overrides for demo sample interactions when user is exploring before signing in
  const [demoDonations, setDemoDonations] = useState<FoodDonation[]>(SAMPLE_DONATIONS);
  const [demoFridgeItems, setDemoFridgeItems] = useState<Record<string, FridgeInventoryItem[]>>(
    SAMPLE_FRIDGE_ITEMS
  );
  const [demoEvents, setDemoEvents] = useState<EventRescue[]>(SAMPLE_EVENTS);
  const [demoTracking, setDemoTracking] = useState<Record<string, TrackingEvent[]>>(
    SAMPLE_TRACKING_EVENTS
  );
  const [demoRequests, setDemoRequests] = useState<FoodRequest[]>([]);
  const [demoReports, setDemoReports] = useState<SafetyReport[]>(SAMPLE_REPORTS);

  const addToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isAdmin = useMemo(() => {
    if (!firebaseUser) return false;
    return (
      (firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified) ||
      profile?.role === 'admin'
    );
  }, [firebaseUser, profile]);

  const activeRole: UserRole = profile ? profile.role : previewRole;

  // Automatic expiry detection on sample + live listings (never extends safety deadlines)
  useEffect(() => {
    const checkExpiry = () => {
      const now = Date.now();
      setDemoDonations((prev) =>
        prev.map((d) => {
          const dl = Date.parse(d.deadlineTime);
          if (
            !Number.isNaN(dl) &&
            dl < now &&
            ['Available', 'Requested', 'Accepted'].includes(d.status)
          ) {
            return { ...d, status: 'Expired' };
          }
          return d;
        })
      );
    };
    checkExpiry();
    const timer = setInterval(checkExpiry, 60000);
    return () => clearInterval(timer);
  }, []);

  // Load public collections cleanly
  const loadPublicCollections = useCallback(async () => {
    setLoadingData(true);
    try {
      const [donSnap, fridgeSnap, eventSnap, shelterSnap, usersSnap] = await Promise.all([
        getDocs(query(collection(db, 'donations'), where('status', '!=', 'Cancelled'), limit(30))),
        getDocs(query(collection(db, 'fridges'), where('temperatureC', '<=', 20), limit(20))),
        getDocs(query(collection(db, 'events'), where('expectedAttendance', '>=', 10), limit(20))),
        getDocs(query(collection(db, 'animalShelters'), where('requiredKg', '>', 0), limit(20))),
        getDocs(query(collection(db, 'users'), where('suspended', '==', false), limit(30))),
      ]);

      const fetchedDonations = donSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FoodDonation, 'id'>),
        isDemoSample: false,
      }));
      setLiveDonations(fetchedDonations);

      const fetchedFridges = fridgeSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CommunityFridge, 'id'>),
        isDemoSample: false,
      }));
      setLiveFridges(fetchedFridges);

      const itemMap: Record<string, FridgeInventoryItem[]> = {};
      for (const fr of fetchedFridges) {
        const invSnap = await getDocs(query(collection(db, 'fridges', fr.id, 'inventory'), limit(30)));
        itemMap[fr.id] = invSnap.docs.map((docItem) => ({
          id: docItem.id,
          ...(docItem.data() as Omit<FridgeInventoryItem, 'id'>),
        }));
      }
      setLiveFridgeItems(itemMap);

      setLiveEvents(
        eventSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EventRescue, 'id'>),
          isDemoSample: false,
        }))
      );
      setLiveShelters(
        shelterSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AnimalShelter, 'id'>),
          isDemoSample: false,
        }))
      );
      setLiveUsers(
        usersSnap.docs.map((d) => ({
          ...(d.data() as UserPublic),
          isDemoSample: false,
        }))
      );
    } catch (err) {
      console.warn('Initial Firestore public read note:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Auth listener & profile hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const pubRef = doc(db, 'users', user.uid);
          const pubSnap = await getDoc(pubRef);
          if (pubSnap.exists()) {
            const data = pubSnap.data() as UserPublic;
            setProfile(data);
            setPreviewRole(data.role);
          } else {
            setProfile(null);
            setAuthModalOpen(true);
          }
          const privSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'info'));
          if (privSnap.exists()) {
            setPrivateProfile(privSnap.data() as UserPrivate);
          }
        } catch (err) {
          console.error('Error loading user profile:', err);
        }
      } else {
        setProfile(null);
        setPrivateProfile(null);
        setNotifications([]);
        setLiveRequests([]);
        setLiveReports([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (authReady) {
      loadPublicCollections();
    }
  }, [authReady, loadPublicCollections]);

  // Scoped real-time listeners only when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AppNotification, 'id'>),
          }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      }
    );

    const reqAsRequester = query(
      collection(db, 'requests'),
      where('requesterUid', '==', uid),
      limit(30)
    );
    const reqAsDonor = query(
      collection(db, 'requests'),
      where('donorUid', '==', uid),
      limit(30)
    );

    let requesterRows: FoodRequest[] = [];
    let donorRows: FoodRequest[] = [];
    const mergeReqs = () => {
      const seen = new Map<string, FoodRequest>();
      [...requesterRows, ...donorRows].forEach((r) => seen.set(r.id, r));
      setLiveRequests(Array.from(seen.values()));
    };

    const unsubReq1 = onSnapshot(
      reqAsRequester,
      (snap) => {
        requesterRows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodRequest, 'id'>) }));
        mergeReqs();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'requests')
    );

    const unsubReq2 = onSnapshot(
      reqAsDonor,
      (snap) => {
        donorRows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodRequest, 'id'>) }));
        mergeReqs();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'requests')
    );

    let unsubReports = () => {};
    if (firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified) {
      unsubReports = onSnapshot(
        query(collection(db, 'reports'), limit(30)),
        (snap) => {
          setLiveReports(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SafetyReport, 'id'>) })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'reports')
      );
    }

    return () => {
      unsubNotif();
      unsubReq1();
      unsubReq2();
      unsubReports();
    };
  }, [authReady, firebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      addToast('success', 'Signed in with Google.');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Sign-in cancelled';
      addToast('error', `Authentication error: ${message}`);
    }
  }, [addToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setPrivateProfile(null);
    addToast('info', 'Signed out of FoodLoop.');
  }, [addToast]);

  const saveProfileSetup = useCallback(
    async (data: {
      displayName: string;
      role: UserRole;
      organizationName?: string;
      city?: string;
      phone?: string;
      address?: string;
    }) => {
      if (!firebaseUser) return;
      const uid = firebaseUser.uid;
      const pubRef = doc(db, 'users', uid);
      const privRef = doc(db, 'users', uid, 'private', 'info');
      const isBootstrapAdmin =
        firebaseUser.email === ADMIN_EMAIL && firebaseUser.emailVerified && data.role === 'admin';
      const initialRole: UserRole = isBootstrapAdmin ? 'donor_restaurant' : data.role;

      try {
        const existingSnap = await getDoc(pubRef);
        if (!existingSnap.exists()) {
          await setDoc(pubRef, {
            uid,
            displayName: data.displayName.trim().slice(0, 100),
            role: initialRole,
            organizationName: (data.organizationName || '').trim().slice(0, 120),
            city: (data.city || 'Bengaluru').trim().slice(0, 80),
            verified: false,
            suspended: false,
            points: 0,
            mealsShared: 0,
            deliveriesCompleted: 0,
            badges: ['New Contributor'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (isBootstrapAdmin) {
            await updateDoc(pubRef, {
              role: 'admin',
              verified: true,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          const updatePayload: Record<string, unknown> = {
            displayName: data.displayName.trim().slice(0, 100),
            role: isBootstrapAdmin ? 'admin' : data.role,
            organizationName: (data.organizationName || '').trim().slice(0, 120),
            city: (data.city || 'Bengaluru').trim().slice(0, 80),
            updatedAt: serverTimestamp(),
          };
          await updateDoc(pubRef, updatePayload);
        }

        const privSnap = await getDoc(privRef);
        const privPayload = {
          uid,
          email: firebaseUser.email || 'user@foodloop.org',
          phone: (data.phone || '').trim().slice(0, 40),
          address: (data.address || '').trim().slice(0, 240),
          updatedAt: serverTimestamp(),
        };
        if (!privSnap.exists()) {
          await setDoc(privRef, privPayload);
        } else {
          await updateDoc(privRef, {
            email: privPayload.email,
            phone: privPayload.phone,
            address: privPayload.address,
            updatedAt: serverTimestamp(),
          });
        }

        const refreshed = await getDoc(pubRef);
        if (refreshed.exists()) {
          const nextProf = refreshed.data() as UserPublic;
          setProfile(nextProf);
          setPreviewRole(nextProf.role);
        }
        setPrivateProfile({
          uid,
          email: privPayload.email,
          phone: privPayload.phone,
          address: privPayload.address,
        });
        setAuthModalOpen(false);
        addToast('success', 'FoodLoop profile saved.');
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    },
    [firebaseUser, addToast, loadPublicCollections]
  );

  const createDonation = useCallback(
    async (
      payload: Omit<
        FoodDonation,
        'id' | 'donorUid' | 'donorName' | 'status' | 'trackingId' | 'createdAt' | 'updatedAt' | 'isDemoSample'
      >
    ): Promise<FoodDonation | null> => {
      if (!payload.safetyChecked) {
        addToast('error', 'Food safety checklist confirmation is required before publishing.');
        return null;
      }

      const trackingId = `FL-2026-${Math.floor(100 + Math.random() * 899)}`;

      if (!firebaseUser || !profile) {
        addToast('info', 'Sign in with Google to save live donations to the database. Added to local session preview.');
        const localNew: FoodDonation = {
          ...payload,
          id: `local-don-${Date.now()}`,
          donorUid: 'local-preview',
          donorName: 'Your Kitchen (Preview)',
          status: 'Available',
          trackingId,
          distanceKm: 0.8,
          isDemoSample: true,
        };
        setDemoDonations((prev) => [localNew, ...prev]);
        setDemoTracking((prev) => ({
          ...prev,
          [trackingId]: [
            {
              id: `evt-${Date.now()}`,
              donationId: localNew.id,
              stage: 'Food Listed',
              note: 'Safety checklist confirmed and listing published (session preview).',
              actorUid: 'local-preview',
              actorName: localNew.donorName,
              timestampLabel: 'Just now',
            },
          ],
        }));
        setSelectedTrackingId(trackingId);
        return localNew;
      }

      try {
        const docBody = {
          donorUid: firebaseUser.uid,
          donorName: profile.organizationName || profile.displayName,
          donorType: payload.donorType,
          foodName: payload.foodName.trim().slice(0, 120),
          description: payload.description.trim().slice(0, 600),
          imageUrl: (payload.imageUrl || '').slice(0, 500),
          category: payload.category,
          dietaryType: payload.dietaryType,
          quantityKg: Number(payload.quantityKg),
          servings: Math.round(Number(payload.servings)),
          prepTime: payload.prepTime.slice(0, 64),
          deadlineTime: payload.deadlineTime.slice(0, 64),
          storageCondition: payload.storageCondition,
          areaLabel: payload.areaLabel.trim().slice(0, 160),
          lat: Number(payload.lat),
          lng: Number(payload.lng),
          allergens: (payload.allergens || 'None specified').slice(0, 200),
          pricingType: payload.pricingType,
          specialInstructions: (payload.specialInstructions || '').slice(0, 300),
          safetyChecked: true,
          isAnimalSuitable: Boolean(payload.isAnimalSuitable),
          status: 'Available' as DonationStatus,
          trackingId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        const ref = await addDoc(collection(db, 'donations'), docBody);
        await addDoc(collection(db, 'donations', ref.id, 'trackingEvents'), {
          donationId: ref.id,
          stage: 'Food Listed' as TrackingStage,
          note: `${docBody.servings} servings verified safe and listed by ${docBody.donorName}.`,
          actorUid: firebaseUser.uid,
          actorName: docBody.donorName,
          createdAt: serverTimestamp(),
        });

        const created: FoodDonation = {
          ...docBody,
          id: ref.id,
          distanceKm: 1.0,
          isDemoSample: false,
        };
        setLiveDonations((prev) => [created, ...prev]);
        setSelectedTrackingId(trackingId);
        addToast('success', `Donation published with tracking ID ${trackingId}.`);
        return created;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'donations');
      }
    },
    [firebaseUser, profile, addToast]
  );

  const requestDonation = useCallback(
    async ({
      donation,
      requestedServings,
      isAnonymousRequest,
      notes,
    }: {
      donation: FoodDonation;
      requestedServings: number;
      isAnonymousRequest: boolean;
      notes: string;
    }) => {
      if (donation.status !== 'Available') {
        addToast('error', 'This food listing is no longer open for new requests.');
        return;
      }

      if (!firebaseUser || !profile || donation.isDemoSample) {
        const display = isAnonymousRequest
          ? 'Anonymous Neighbor'
          : profile?.organizationName || profile?.displayName || 'Community Receiver (Preview)';
        const req: FoodRequest = {
          id: `demo-req-${Date.now()}`,
          donationId: donation.id,
          donorUid: donation.donorUid,
          requesterUid: firebaseUser?.uid || 'local-receiver',
          requesterDisplay: display,
          isAnonymousRequest,
          requestedServings,
          notes,
          status: 'Pending',
          isDemoSample: true,
        };
        setDemoRequests((prev) => [req, ...prev]);
        setDemoDonations((prev) =>
          prev.map((d) =>
            d.id === donation.id
              ? { ...d, status: 'Requested', acceptedReceiverName: display }
              : d
          )
        );
        addToast(
          'success',
          isAnonymousRequest
            ? 'Dignified anonymous request sent. Your identity remains private.'
            : 'Food request sent successfully.'
        );
        return;
      }

      try {
        const display = isAnonymousRequest
          ? 'Anonymous Neighbor'
          : (profile.organizationName || profile.displayName).slice(0, 120);

        await addDoc(collection(db, 'requests'), {
          donationId: donation.id,
          donorUid: donation.donorUid,
          requesterUid: firebaseUser.uid,
          requesterDisplay: display,
          isAnonymousRequest,
          requestedServings: Math.round(requestedServings),
          notes: notes.trim().slice(0, 300),
          status: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'donations', donation.id), {
          status: 'Requested',
          acceptedReceiverUid: firebaseUser.uid,
          acceptedReceiverName: display,
          updatedAt: serverTimestamp(),
        });

        await addDoc(collection(db, 'notifications'), {
          recipientUid: donation.donorUid,
          type: 'request',
          title: 'New Food Request Received',
          message: `${display} requested ${requestedServings} servings of "${donation.foodName}".`,
          read: false,
          createdAt: serverTimestamp(),
        });

        setLiveDonations((prev) =>
          prev.map((d) =>
            d.id === donation.id
              ? { ...d, status: 'Requested', acceptedReceiverUid: firebaseUser.uid, acceptedReceiverName: display }
              : d
          )
        );
        addToast('success', 'Food request submitted to donor.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'requests');
      }
    },
    [firebaseUser, profile, addToast]
  );

  const respondToRequest = useCallback(
    async (requestId: string, decision: 'Accepted' | 'Rejected') => {
      const targetDemo = demoRequests.find((r) => r.id === requestId);
      if (targetDemo || !firebaseUser) {
        setDemoRequests((prev) =>
          prev.map((r) => (r.id === requestId ? { ...r, status: decision } : r))
        );
        if (targetDemo && decision === 'Accepted') {
          setDemoDonations((prev) =>
            prev.map((d) =>
              d.id === targetDemo.donationId
                ? { ...d, status: 'Accepted', acceptedReceiverName: targetDemo.requesterDisplay }
                : d
            )
          );
        }
        addToast('success', `Request marked as ${decision}.`);
        return;
      }

      const reqObj = liveRequests.find((r) => r.id === requestId);
      if (!reqObj) return;
      try {
        await updateDoc(doc(db, 'requests', requestId), {
          status: decision,
          updatedAt: serverTimestamp(),
        });
        if (decision === 'Accepted') {
          await updateDoc(doc(db, 'donations', reqObj.donationId), {
            status: 'Accepted',
            acceptedReceiverUid: reqObj.requesterUid,
            acceptedReceiverName: reqObj.requesterDisplay,
            updatedAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'donations', reqObj.donationId, 'trackingEvents'), {
            donationId: reqObj.donationId,
            stage: 'Request Accepted' as TrackingStage,
            note: `Request accepted for ${reqObj.requesterDisplay} (${reqObj.requestedServings} servings).`,
            actorUid: firebaseUser.uid,
            actorName: profile?.displayName || 'Donor',
            createdAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'notifications'), {
            recipientUid: reqObj.requesterUid,
            type: 'accepted',
            title: 'Food Request Accepted',
            message: `Your request for ${reqObj.requestedServings} servings was accepted.`,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
        addToast('success', `Request ${decision.toLowerCase()}.`);
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
      }
    },
    [demoRequests, liveRequests, firebaseUser, profile, addToast, loadPublicCollections]
  );

  const updateDonationStatus = useCallback(
    async (
      donationId: string,
      nextStatus: DonationStatus,
      extra?: { proofNote?: string; receiverName?: string; volunteerName?: string }
    ) => {
      const all = [...liveDonations, ...demoDonations];
      const don = all.find((d) => d.id === donationId);
      if (!don) return;

      const stageMap: Partial<Record<DonationStatus, TrackingStage>> = {
        Accepted: 'Request Accepted',
        'Volunteer Assigned': 'Volunteer Assigned',
        Collected: 'Food Collected',
        Delivered: 'Food Delivered',
        'Delivery Verified': 'Delivery Verified',
      };
      const stage = stageMap[nextStatus] || 'Food Listed';

      if (don.isDemoSample || !firebaseUser || !profile) {
        const volName = extra?.volunteerName || profile?.displayName || 'Volunteer Courier';
        setDemoDonations((prev) =>
          prev.map((d) =>
            d.id === donationId
              ? {
                  ...d,
                  status: nextStatus,
                  assignedVolunteerName:
                    nextStatus === 'Volunteer Assigned' ? volName : d.assignedVolunteerName,
                  acceptedReceiverName: extra?.receiverName || d.acceptedReceiverName,
                }
              : d
          )
        );
        setDemoTracking((prev) => ({
          ...prev,
          [don.trackingId]: [
            ...(prev[don.trackingId] || []),
            {
              id: `evt-${Date.now()}`,
              donationId,
              stage,
              note: `Stage updated to ${stage}.`,
              proofNote: extra?.proofNote,
              actorUid: firebaseUser?.uid || 'preview-actor',
              actorName: volName,
              timestampLabel: 'Just now',
            },
          ],
        }));
        addToast('success', `Tracking ${don.trackingId} updated to ${nextStatus}.`);
        return;
      }

      try {
        const updatePayload: Record<string, unknown> = {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        };
        if (nextStatus === 'Volunteer Assigned') {
          updatePayload.assignedVolunteerUid = firebaseUser.uid;
          updatePayload.assignedVolunteerName = extra?.volunteerName || profile.displayName;
        }
        await updateDoc(doc(db, 'donations', donationId), updatePayload);
        await addDoc(collection(db, 'donations', donationId, 'trackingEvents'), {
          donationId,
          stage,
          note: `Status updated to ${nextStatus}.`,
          ...(extra?.proofNote ? { proofNote: extra.proofNote.slice(0, 300) } : {}),
          actorUid: firebaseUser.uid,
          actorName: profile.displayName,
          createdAt: serverTimestamp(),
        });

        // Award verified reward points ONLY upon Delivery Verified
        if (nextStatus === 'Delivery Verified') {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            points: (profile.points || 0) + 50,
            updatedAt: serverTimestamp(),
          });
          await addDoc(collection(db, 'notifications'), {
            recipientUid: don.donorUid,
            type: 'delivery',
            title: 'Delivery Verified',
            message: `${don.foodName} (${don.trackingId}) was verified delivered to recipient.`,
            read: false,
            createdAt: serverTimestamp(),
          });
        }

        addToast('success', `Updated ${don.trackingId} to ${nextStatus}.`);
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `donations/${donationId}`);
      }
    },
    [liveDonations, demoDonations, firebaseUser, profile, addToast, loadPublicCollections]
  );

  const cancelDonation = useCallback(
    async (donationId: string) => {
      await updateDonationStatus(donationId, 'Cancelled');
    },
    [updateDonationStatus]
  );

  const addFridgeItem = useCallback(
    async (
      fridgeId: string,
      item: Omit<FridgeInventoryItem, 'id' | 'fridgeId' | 'addedByUid' | 'status' | 'createdAt'>
    ) => {
      if (!firebaseUser || fridgeId.startsWith('fridge-')) {
        const newItem: FridgeInventoryItem = {
          ...item,
          id: `fi-${Date.now()}`,
          fridgeId,
          addedByUid: firebaseUser?.uid || 'community-member',
          status: 'Available',
          isDemoSample: true,
        };
        setDemoFridgeItems((prev) => ({
          ...prev,
          [fridgeId]: [newItem, ...(prev[fridgeId] || [])],
        }));
        addToast('success', `Added "${item.itemName}" to community fridge.`);
        return;
      }

      try {
        await addDoc(collection(db, 'fridges', fridgeId, 'inventory'), {
          fridgeId,
          itemName: item.itemName.trim().slice(0, 120),
          category: item.category.slice(0, 60),
          quantityText: item.quantityText.slice(0, 60),
          dietaryType: item.dietaryType,
          expiresAt: item.expiresAt.slice(0, 64),
          addedByUid: firebaseUser.uid,
          status: 'Available',
          createdAt: serverTimestamp(),
        });
        addToast('success', `Added "${item.itemName}" to community fridge.`);
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `fridges/${fridgeId}/inventory`);
      }
    },
    [firebaseUser, addToast, loadPublicCollections]
  );

  const claimFridgeItem = useCallback(
    async (fridgeId: string, itemId: string) => {
      if (!firebaseUser || fridgeId.startsWith('fridge-')) {
        setDemoFridgeItems((prev) => ({
          ...prev,
          [fridgeId]: (prev[fridgeId] || []).map((it) =>
            it.id === itemId ? { ...it, status: 'Claimed' } : it
          ),
        }));
        addToast('success', 'Item marked as claimed from fridge.');
        return;
      }
      try {
        await updateDoc(doc(db, 'fridges', fridgeId, 'inventory', itemId), {
          status: 'Claimed',
        });
        addToast('success', 'Item marked as claimed from fridge.');
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `fridges/${fridgeId}/inventory/${itemId}`);
      }
    },
    [firebaseUser, addToast, loadPublicCollections]
  );

  const createEventRescue = useCallback(
    async (
      payload: Omit<EventRescue, 'id' | 'organizerUid' | 'organizerName' | 'status' | 'createdAt' | 'updatedAt'>
    ) => {
      if (!firebaseUser || !profile) {
        const localEvt: EventRescue = {
          ...payload,
          id: `evt-res-${Date.now()}`,
          organizerUid: 'local-org',
          organizerName: 'Your Event Team (Preview)',
          status: 'Scheduled',
          isDemoSample: true,
        };
        setDemoEvents((prev) => [localEvt, ...prev]);
        addToast('success', `Scheduled event food rescue for "${payload.title}".`);
        return;
      }
      try {
        await addDoc(collection(db, 'events'), {
          title: payload.title.trim().slice(0, 140),
          eventType: payload.eventType,
          organizerUid: firebaseUser.uid,
          organizerName: (profile.organizationName || profile.displayName).slice(0, 120),
          eventDate: payload.eventDate.slice(0, 64),
          expectedAttendance: Math.round(payload.expectedAttendance),
          estimatedSurplusMeals: Math.round(payload.estimatedSurplusMeals),
          locationLabel: payload.locationLabel.trim().slice(0, 180),
          assignedNgoName: (payload.assignedNgoName || '').slice(0, 120),
          assignedVolunteerName: (payload.assignedVolunteerName || '').slice(0, 120),
          status: 'Scheduled',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        addToast('success', `Event rescue registered for "${payload.title}".`);
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'events');
      }
    },
    [firebaseUser, profile, addToast, loadPublicCollections]
  );

  const assignEventTeam = useCallback(
    async (eventId: string, ngoName: string, volunteerName: string) => {
      if (!firebaseUser || eventId.startsWith('evt-res-')) {
        setDemoEvents((prev) =>
          prev.map((e) =>
            e.id === eventId
              ? {
                  ...e,
                  assignedNgoName: ngoName,
                  assignedVolunteerName: volunteerName,
                  status: 'Volunteer Assigned',
                }
              : e
          )
        );
        addToast('success', 'NGO & volunteer rescue team assigned to event.');
        return;
      }
      try {
        await updateDoc(doc(db, 'events', eventId), {
          assignedNgoName: ngoName.slice(0, 120),
          assignedVolunteerName: volunteerName.slice(0, 120),
          status: 'Volunteer Assigned',
          updatedAt: serverTimestamp(),
        });
        addToast('success', 'NGO & volunteer rescue team assigned.');
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `events/${eventId}`);
      }
    },
    [firebaseUser, addToast, loadPublicCollections]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!firebaseUser) return;
      try {
        await updateDoc(doc(db, 'notifications', id), { read: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
      }
    },
    [firebaseUser]
  );

  const submitReport = useCallback(
    async (payload: {
      targetType: 'donation' | 'user' | 'fridge';
      targetId: string;
      reason: string;
      details: string;
    }) => {
      if (!firebaseUser) {
        setDemoReports((prev) => [
          {
            id: `rep-${Date.now()}`,
            reporterUid: 'local-user',
            ...payload,
            status: 'Open',
            isDemoSample: true,
          },
          ...prev,
        ]);
        addToast('success', 'Safety report logged for review.');
        return;
      }
      try {
        await addDoc(collection(db, 'reports'), {
          reporterUid: firebaseUser.uid,
          targetType: payload.targetType,
          targetId: payload.targetId.slice(0, 128),
          reason: payload.reason.slice(0, 120),
          details: payload.details.slice(0, 500),
          status: 'Open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        addToast('success', 'Report submitted to FoodLoop moderation team.');
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'reports');
      }
    },
    [firebaseUser, addToast]
  );

  const adminVerifyUser = useCallback(
    async (uid: string, verified: boolean) => {
      if (!isAdmin) {
        addToast('error', 'Administrator role required.');
        return;
      }
      try {
        await updateDoc(doc(db, 'users', uid), {
          verified,
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, 'notifications'), {
          recipientUid: uid,
          type: 'verification',
          title: verified ? 'Organization Verified' : 'Verification Removed',
          message: verified
            ? 'Your FoodLoop organization profile has been verified by an administrator.'
            : 'Your verification badge was updated by an administrator.',
          read: false,
          createdAt: serverTimestamp(),
        });
        addToast('success', `User verification updated.`);
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, addToast, loadPublicCollections]
  );

  const adminSuspendUser = useCallback(
    async (uid: string, suspended: boolean) => {
      if (!isAdmin) {
        addToast('error', 'Administrator role required.');
        return;
      }
      try {
        await updateDoc(doc(db, 'users', uid), {
          suspended,
          updatedAt: serverTimestamp(),
        });
        addToast('success', suspended ? 'Account suspended.' : 'Account restored.');
        loadPublicCollections();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [isAdmin, addToast, loadPublicCollections]
  );

  const adminResolveReport = useCallback(
    async (reportId: string, status: 'Resolved' | 'Dismissed') => {
      if (reportId.startsWith('rep-sample-') || reportId.startsWith('rep-')) {
        setDemoReports((prev) =>
          prev.map((r) => (r.id === reportId ? { ...r, status } : r))
        );
        addToast('success', `Report marked ${status}.`);
        return;
      }
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'reports', reportId), {
          status,
          updatedAt: serverTimestamp(),
        });
        addToast('success', `Report ${status.toLowerCase()}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `reports/${reportId}`);
      }
    },
    [isAdmin, addToast]
  );

  // Hydrate live tracking events for selected tracking ID when live donation selected
  useEffect(() => {
    const liveMatch = liveDonations.find((d) => d.trackingId === selectedTrackingId);
    if (!liveMatch) return;
    getDocs(
      query(
        collection(db, 'donations', liveMatch.id, 'trackingEvents'),
        orderBy('createdAt', 'asc'),
        limit(20)
      )
    )
      .then((snap) => {
        setLiveTrackingByCode((prev) => ({
          ...prev,
          [liveMatch.trackingId]: snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TrackingEvent, 'id'>),
          })),
        }));
      })
      .catch((err) => console.warn('Tracking fetch note:', err));
  }, [selectedTrackingId, liveDonations]);

  const donations = useMemo(() => [...liveDonations, ...demoDonations], [liveDonations, demoDonations]);
  const requests = useMemo(() => [...liveRequests, ...demoRequests], [liveRequests, demoRequests]);
  const fridges = useMemo(() => [...liveFridges, ...SAMPLE_FRIDGES], [liveFridges]);
  const fridgeItemsByFridge = useMemo(
    () => ({ ...demoFridgeItems, ...liveFridgeItems }),
    [demoFridgeItems, liveFridgeItems]
  );
  const events = useMemo(() => [...liveEvents, ...demoEvents], [liveEvents, demoEvents]);
  const animalShelters = useMemo(
    () => [...liveShelters, ...SAMPLE_ANIMAL_SHELTERS],
    [liveShelters]
  );
  const leaderboard = useMemo(
    () =>
      [...liveUsers, ...SAMPLE_LEADERBOARD].sort((a, b) => (b.points || 0) - (a.points || 0)),
    [liveUsers]
  );
  const reports = useMemo(() => [...liveReports, ...demoReports], [liveReports, demoReports]);
  const trackingByCode = useMemo(
    () => ({ ...demoTracking, ...liveTrackingByCode }),
    [demoTracking, liveTrackingByCode]
  );

  return (
    <FoodLoopContext.Provider
      value={{
        route,
        setRoute,
        authReady,
        firebaseUser,
        profile,
        privateProfile,
        isAdmin,
        previewRole,
        setPreviewRole,
        activeRole,
        authModalOpen,
        setAuthModalOpen,
        signInWithGoogle,
        logout,
        saveProfileSetup,
        donations,
        requests,
        fridges,
        fridgeItemsByFridge,
        events,
        animalShelters,
        leaderboard,
        reports,
        notifications,
        trackingByCode,
        loadingData,
        selectedTrackingId,
        setSelectedTrackingId,
        toasts,
        addToast,
        dismissToast,
        createDonation,
        updateDonationStatus,
        cancelDonation,
        requestDonation,
        respondToRequest,
        addFridgeItem,
        claimFridgeItem,
        createEventRescue,
        assignEventTeam,
        markNotificationRead,
        submitReport,
        adminVerifyUser,
        adminSuspendUser,
        adminResolveReport,
      }}
    >
      {children}
    </FoodLoopContext.Provider>
  );
}

export function useFoodLoop() {
  const ctx = useContext(FoodLoopContext);
  if (!ctx) throw new Error('useFoodLoop must be used inside FoodLoopProvider');
  return ctx;
}
