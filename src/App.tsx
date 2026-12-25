import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import {
  DESKTOP_FLIP_DURATION_MS,
  InteractiveMagazine,
  MOBILE_FLIP_DURATION_MS,
} from './components/InteractiveMagazine';
import { auth, googleProvider } from './lib/firebase';
import { loadMyRegistration } from './services/registrations';
import {
  TOTAL_PAGES,
  TOTAL_SPREADS,
  type RegistrationFormData,
  type SubmittedRegistration,
} from './types/magazine';

const EMPTY_FORM: RegistrationFormData = {
  fullName: '',
  department: '',
  attendance: '',
  guestCount: '',
  guestNames: [],
  declineReason: '',
  iconicTitle: '',
  signatureQuote: '',
  photoDataUrl: '',
};

function pageToSpread(page: number): number {
  if (page <= 0) return 0;
  if (page <= 2) return 1;
  return 2;
}

export default function App() {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 940 : true
  );
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [mobilePage, setMobilePage] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  // Firebase Auth & cloud RSVP state (single authoritative record per Google UID)
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoadingRecord, setIsLoadingRecord] = useState(false);

  // Ref-based mutex prevents race conditions from rapid clicks, swipes, or held arrow keys
  const isFlippingRef = useRef(false);
  const flipTimerRef = useRef<number | null>(null);

  const [formData, setFormData] = useState<RegistrationFormData>(EMPTY_FORM);
  const [submittedRecord, setSubmittedRecord] =
    useState<SubmittedRegistration | null>(null);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 940px)');
    const handleChange = () => {
      setIsDesktop(mq.matches);
    };
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setSubmittedRecord(null);
        setFormData(EMPTY_FORM);
        setIsLoadingRecord(false);
        setAuthReady(true);
        return;
      }

      setAuthReady(true);
      setIsLoadingRecord(true);
      try {
        const existing = await loadMyRegistration(nextUser.uid);
        if (!active) return;
        if (existing) {
          setSubmittedRecord(existing);
          setFormData({
            fullName: existing.fullName,
            department: existing.department,
            attendance: existing.attendance,
            guestCount: existing.guestCount,
            guestNames: existing.guestNames,
            declineReason: existing.declineReason,
            iconicTitle: existing.iconicTitle,
            signatureQuote: existing.signatureQuote,
            photoDataUrl: existing.photoDataUrl,
          });
        } else {
          setSubmittedRecord(null);
          setFormData({
            ...EMPTY_FORM,
            fullName: nextUser.displayName?.trim().slice(0, 100) ?? '',
          });
        }
      } catch (err) {
        if (!active) return;
        console.error('Failed to load RSVP record:', err);
        setAuthError('Không thể tải trạng thái đăng ký. Vui lòng thử lại.');
      } finally {
        if (active) setIsLoadingRecord(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Google Sign-In error:', code, err);
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Bạn đã đóng cửa sổ đăng nhập Google.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Trình duyệt đã chặn cửa sổ bật lên. Vui lòng cho phép popup để đăng nhập.');
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Tên miền "${window.location.hostname}" chưa được cấp phép trong Firebase Authentication (Authorized domains).`
        );
      } else if (code === 'auth/network-request-failed') {
        setAuthError('Lỗi kết nối mạng khi đăng nhập Google. Vui lòng thử lại.');
      } else {
        setAuthError(
          code
            ? `Đăng nhập Google chưa thành công (${code}). Vui lòng thử lại.`
            : 'Đăng nhập Google chưa thành công. Vui lòng thử lại.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [isSigningIn]);

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const lockFlip = useCallback(() => {
    isFlippingRef.current = true;
    setIsFlipping(true);
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
    }
    const duration = isDesktop
      ? DESKTOP_FLIP_DURATION_MS
      : MOBILE_FLIP_DURATION_MS;
    flipTimerRef.current = window.setTimeout(() => {
      isFlippingRef.current = false;
      setIsFlipping(false);
      flipTimerRef.current = null;
    }, duration + 40);
  }, [isDesktop]);

  const handleGoToPage = useCallback(
    (targetPage: number, options?: { immediate?: boolean }) => {
      const clamped = Math.max(0, Math.min(TOTAL_PAGES - 1, targetPage));
      const targetSpread = pageToSpread(clamped);

      if (options?.immediate) {
        setMobilePage(clamped);
        setSpreadIndex(targetSpread);
        return;
      }

      if (isFlippingRef.current) return;
      const willFlip = isDesktop
        ? targetSpread !== spreadIndex
        : clamped !== mobilePage;
      if (!willFlip) return;

      lockFlip();
      setMobilePage(clamped);
      setSpreadIndex(targetSpread);
    },
    [isDesktop, lockFlip, mobilePage, spreadIndex]
  );

  const handleNext = useCallback(() => {
    if (isFlippingRef.current) return;
    if (isDesktop) {
      if (spreadIndex >= TOTAL_SPREADS - 1) return;
      const next = spreadIndex + 1;
      lockFlip();
      setSpreadIndex(next);
      setMobilePage(next === 0 ? 0 : next === 1 ? 1 : 3);
    } else {
      if (mobilePage >= TOTAL_PAGES - 1) return;
      const next = mobilePage + 1;
      lockFlip();
      setMobilePage(next);
      setSpreadIndex(pageToSpread(next));
    }
  }, [isDesktop, lockFlip, mobilePage, spreadIndex]);

  const handlePrev = useCallback(() => {
    if (isFlippingRef.current) return;
    if (isDesktop) {
      if (spreadIndex <= 0) return;
      const next = spreadIndex - 1;
      lockFlip();
      setSpreadIndex(next);
      setMobilePage(next === 0 ? 0 : next === 1 ? 1 : 3);
    } else {
      if (mobilePage <= 0) return;
      const next = mobilePage - 1;
      lockFlip();
      setMobilePage(next);
      setSpreadIndex(pageToSpread(next));
    }
  }, [isDesktop, lockFlip, mobilePage, spreadIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isFlippingRef.current || e.repeat) return;
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev]);

  const handleFieldChange = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmitSuccess = (record: SubmittedRegistration) => {
    setSubmittedRecord(record);
  };

  return (
    <div className="relative flex h-dvh w-full max-w-[100vw] items-center justify-center overflow-hidden bg-[#F4F3EF] text-[#14171F]">
      <AmbientBackdrop />

      {/* Full-viewport centered interactive magazine studio stage (no navbars) */}
      <main className="relative z-20 flex h-full w-full items-center justify-center overflow-hidden">
        <InteractiveMagazine
          isDesktop={isDesktop}
          spreadIndex={spreadIndex}
          mobilePage={mobilePage}
          isFlipping={isFlipping}
          onGoToPage={handleGoToPage}
          onNext={handleNext}
          onPrev={handlePrev}
          formData={formData}
          onChangeField={handleFieldChange}
          submittedRecord={submittedRecord}
          onSubmitSuccess={handleSubmitSuccess}
          authReady={authReady}
          user={user}
          isSigningIn={isSigningIn}
          isLoadingRecord={isLoadingRecord}
          authError={authError}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />
      </main>
    </div>
  );
}
