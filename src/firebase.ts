import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { OrderRecord, UserProfileData } from './types/noir';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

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

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function loadOrCreateUserProfile(user: User): Promise<UserProfileData> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: user.uid,
        displayName: String(data.displayName || user.displayName || 'Guest').slice(0, 100),
        email: String(data.email || user.email || '').slice(0, 160),
        phone: typeof data.phone === 'string' ? data.phone : '',
        streetAddress: typeof data.streetAddress === 'string' ? data.streetAddress : '',
        apartment: typeof data.apartment === 'string' ? data.apartment : '',
        city: typeof data.city === 'string' ? data.city : 'Bengaluru',
      };
    }

    const displayName = (user.displayName || user.email?.split('@')[0] || 'NOIR Member').slice(0, 100);
    const email = (user.email || '').slice(0, 160);
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      email,
      phone: '',
      streetAddress: '',
      apartment: '',
      city: 'Bengaluru',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid: user.uid,
      displayName,
      email,
      phone: '',
      streetAddress: '',
      apartment: '',
      city: 'Bengaluru',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  patch: Pick<UserProfileData, 'displayName' | 'phone' | 'streetAddress' | 'apartment' | 'city'>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      displayName: patch.displayName.trim().slice(0, 100) || 'NOIR Member',
      phone: patch.phone.trim().slice(0, 32),
      streetAddress: patch.streetAddress.trim().slice(0, 200),
      apartment: patch.apartment.trim().slice(0, 100),
      city: patch.city.trim().slice(0, 80) || 'Bengaluru',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        orderNumber: String(data.orderNumber),
        placedAt: String(data.placedAt),
        items: Array.isArray(data.items) ? data.items : [],
        subtotal: Number(data.subtotal || 0),
        deliveryFee: Number(data.deliveryFee || 0),
        serviceTax: Number(data.serviceTax || 0),
        total: Number(data.total || 0),
        customer: data.customer,
        status: data.status || 'Confirmed — Kitchen Preparing',
      } as OrderRecord;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function persistOrderToFirestore(uid: string, order: OrderRecord): Promise<void> {
  const safeId = order.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '') + '_' + Date.now();
  const path = `orders/${safeId}`;
  const boundedItems = order.items.slice(0, 30).map((it) => ({
    cartKey: it.cartKey,
    dishId: it.dishId,
    restaurantId: it.restaurantId,
    title: it.title,
    restaurantName: it.restaurantName,
    unitPrice: it.unitPrice,
    quantity: it.quantity,
    ...(it.selectedOption ? { selectedOption: it.selectedOption } : {}),
    ...(it.specialNotes ? { specialNotes: it.specialNotes } : {}),
  }));

  const customerPayload: Record<string, string> = {
    fullName: order.customer.fullName.trim().slice(0, 100),
    phone: order.customer.phone.trim().slice(0, 32),
    streetAddress: order.customer.streetAddress.trim().slice(0, 200),
    city: order.customer.city.trim().slice(0, 80),
    deliveryWindow: order.customer.deliveryWindow.slice(0, 80),
    paymentMethod: order.customer.paymentMethod.slice(0, 80),
  };
  if (order.customer.apartment?.trim()) {
    customerPayload.apartment = order.customer.apartment.trim().slice(0, 100);
  }
  if (order.customer.courierNote?.trim()) {
    customerPayload.courierNote = order.customer.courierNote.trim().slice(0, 240);
  }

  try {
    await setDoc(doc(db, 'orders', safeId), {
      orderNumber: order.orderNumber.slice(0, 24),
      userId: uid,
      placedAt: order.placedAt.slice(0, 64),
      items: boundedItems,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      serviceTax: order.serviceTax,
      total: order.total,
      customer: customerPayload,
      status: order.status,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
