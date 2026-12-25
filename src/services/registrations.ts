import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { isValidPhotoDataUrlClient } from '../utils/imageCompression';
import type {
  AttendanceOption,
  RegistrationFormData,
  SubmittedRegistration,
} from '../types/magazine';

const COLLECTION_NAME = 'registrations';
export const MAX_GUESTS = 10;

const LIMITS = {
  fullName: 100,
  department: 80,
  guestName: 80,
  declineReason: 160,
  iconicTitle: 80,
  signatureQuote: 500,
  photoDataUrl: 160_000,
} as const;

interface RegistrationDocument {
  userId: string;
  email: string;
  fullName: string;
  department: string;
  attendance: AttendanceOption;
  guestCount: number;
  guestNames: string[];
  declineReason: string;
  iconicTitle: string;
  signatureQuote: string;
  photoDataUrl?: string;
  passId: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

function generatePassId(uid: string, name: string): string {
  const cleanName = name.trim().toUpperCase().replace(/[^A-Z]/g, '');
  const prefix = (cleanName.slice(0, 2) || 'IC').padEnd(2, 'X');
  const seed = `${uid}-${name.trim()}`;
  const hash = Array.from(seed).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9000,
    1000
  );
  return `XBT-2026-${prefix}${String(1000 + hash).slice(0, 4)}`;
}

function formatTimestamp(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return new Date().toISOString();
}

function mapDocToSubmitted(data: RegistrationDocument): SubmittedRegistration {
  const guestCountNum =
    data.attendance === 'yes' &&
    typeof data.guestCount === 'number' &&
    Number.isInteger(data.guestCount) &&
    data.guestCount > 0
      ? Math.min(data.guestCount, MAX_GUESTS)
      : 0;

  return {
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    department: typeof data.department === 'string' ? data.department : '',
    attendance:
      data.attendance === 'yes' || data.attendance === 'no'
        ? data.attendance
        : '',
    guestCount: guestCountNum > 0 ? String(guestCountNum) : '',
    guestNames: Array.isArray(data.guestNames)
      ? data.guestNames
          .filter((item): item is string => typeof item === 'string')
          .slice(0, guestCountNum)
      : [],
    declineReason:
      data.attendance === 'no' && typeof data.declineReason === 'string'
        ? data.declineReason
        : '',
    iconicTitle: typeof data.iconicTitle === 'string' ? data.iconicTitle : '',
    signatureQuote:
      typeof data.signatureQuote === 'string' ? data.signatureQuote : '',
    photoDataUrl:
      typeof data.photoDataUrl === 'string' &&
      isValidPhotoDataUrlClient(data.photoDataUrl)
        ? data.photoDataUrl
        : '',
    passId: typeof data.passId === 'string' ? data.passId : '',
    email: typeof data.email === 'string' ? data.email : undefined,
    submittedAt: formatTimestamp(data.updatedAt ?? data.createdAt),
  };
}

export async function loadMyRegistration(
  uid: string
): Promise<SubmittedRegistration | null> {
  const path = `${COLLECTION_NAME}/${uid}`;
  try {
    const snap = await getDoc(doc(db, COLLECTION_NAME, uid));
    if (!snap.exists()) return null;
    return mapDocToSubmitted(snap.data() as RegistrationDocument);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function sanitizeRegistrationPayload(formData: RegistrationFormData) {
  const isAttending = formData.attendance === 'yes';
  const rawCount = Number(formData.guestCount.trim() || '0');
  const guestCount =
    isAttending && Number.isInteger(rawCount) && rawCount > 0
      ? Math.min(rawCount, MAX_GUESTS)
      : 0;
  const guestNames = isAttending
    ? Array.from({ length: guestCount }, (_, i) =>
        (formData.guestNames[i] ?? '').trim().slice(0, LIMITS.guestName)
      ).filter(Boolean)
    : [];

  const rawPhoto = (formData.photoDataUrl ?? '').trim();
  const photoDataUrl =
    rawPhoto && rawPhoto.length <= LIMITS.photoDataUrl && isValidPhotoDataUrlClient(rawPhoto)
      ? rawPhoto
      : '';

  return {
    fullName: formData.fullName.trim().slice(0, LIMITS.fullName),
    department: formData.department.trim().slice(0, LIMITS.department),
    attendance: (isAttending ? 'yes' : 'no') as 'yes' | 'no',
    guestCount,
    guestNames,
    declineReason: isAttending
      ? ''
      : formData.declineReason.trim().slice(0, LIMITS.declineReason),
    iconicTitle: formData.iconicTitle.trim().slice(0, LIMITS.iconicTitle),
    signatureQuote: formData.signatureQuote
      .trim()
      .slice(0, LIMITS.signatureQuote),
    photoDataUrl,
  };
}

export async function saveMyRegistration({
  user,
  formData,
  existingRecord,
}: {
  user: User;
  formData: RegistrationFormData;
  existingRecord: SubmittedRegistration | null;
}): Promise<SubmittedRegistration> {
  const email = (user.email ?? '').trim();
  if (!email || !user.emailVerified) {
    throw new Error('Tài khoản Google chưa xác minh email.');
  }

  const sanitized = sanitizeRegistrationPayload(formData);
  const path = `${COLLECTION_NAME}/${user.uid}`;
  const docRef = doc(db, COLLECTION_NAME, user.uid);
  const passId =
    existingRecord?.passId && /^XBT-2026-[A-Z0-9]+$/.test(existingRecord.passId)
      ? existingRecord.passId
      : generatePassId(user.uid, sanitized.fullName);

  if (existingRecord) {
    try {
      await updateDoc(docRef, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        userId: user.uid,
        email,
        ...sanitized,
        passId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  return {
    ...sanitized,
    guestCount: sanitized.guestCount > 0 ? String(sanitized.guestCount) : '',
    passId,
    email,
    submittedAt: new Date().toISOString(),
  };
}
