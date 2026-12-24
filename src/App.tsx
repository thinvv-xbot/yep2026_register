import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import {
  DESKTOP_FLIP_DURATION_MS,
  InteractiveMagazine,
  MOBILE_FLIP_DURATION_MS,
} from './components/InteractiveMagazine';
import {
  TOTAL_PAGES,
  TOTAL_SPREADS,
  type RegistrationFormData,
  type SubmittedRegistration,
} from './types/magazine';

const STORAGE_FORM_KEY = 'xbot_yep2026_form_v1';
const STORAGE_SUBMITTED_KEY = 'xbot_yep2026_submitted_v1';

const EMPTY_FORM: RegistrationFormData = {
  fullName: '',
  department: '',
  attendance: '',
  guestCount: '',
  guestNames: [],
  declineReason: '',
  iconicTitle: '',
  signatureQuote: '',
};

function pageToSpread(page: number): number {
  if (page <= 0) return 0;
  if (page <= 2) return 1;
  return 2;
}

function normalizeGuestNames(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => (typeof item === 'string' ? item : ''));
  }
  if (typeof value === 'string' && value.trim()) {
    return value.split(',').map((item) => item.trim());
  }
  return [];
}

export default function App() {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 940 : true
  );
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [mobilePage, setMobilePage] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);

  // Ref-based mutex prevents race conditions from rapid clicks, swipes, or held arrow keys
  const isFlippingRef = useRef(false);
  const flipTimerRef = useRef<number | null>(null);

  const [formData, setFormData] = useState<RegistrationFormData>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_FORM_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, unknown>;
        return {
          fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
          department: typeof parsed.department === 'string' ? parsed.department : '',
          attendance:
            parsed.attendance === 'yes' || parsed.attendance === 'no'
              ? parsed.attendance
              : '',
          guestCount: typeof parsed.guestCount === 'string' ? parsed.guestCount : '',
          guestNames: normalizeGuestNames(parsed.guestNames),
          declineReason:
            typeof parsed.declineReason === 'string' ? parsed.declineReason : '',
          iconicTitle: typeof parsed.iconicTitle === 'string' ? parsed.iconicTitle : '',
          signatureQuote:
            typeof parsed.signatureQuote === 'string' ? parsed.signatureQuote : '',
        };
      }
    } catch {
      // Ignore storage access errors
    }
    return EMPTY_FORM;
  });

  const [submittedRecord, setSubmittedRecord] =
    useState<SubmittedRegistration | null>(() => {
      try {
        const saved = window.localStorage.getItem(STORAGE_SUBMITTED_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Record<string, unknown>;
          return {
            fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
            department: typeof parsed.department === 'string' ? parsed.department : '',
            attendance:
              parsed.attendance === 'yes' || parsed.attendance === 'no'
                ? parsed.attendance
                : '',
            guestCount: typeof parsed.guestCount === 'string' ? parsed.guestCount : '',
            guestNames: normalizeGuestNames(parsed.guestNames),
            declineReason:
              typeof parsed.declineReason === 'string' ? parsed.declineReason : '',
            iconicTitle: typeof parsed.iconicTitle === 'string' ? parsed.iconicTitle : '',
            signatureQuote:
              typeof parsed.signatureQuote === 'string' ? parsed.signatureQuote : '',
            passId: typeof parsed.passId === 'string' ? parsed.passId : '',
            submittedAt: typeof parsed.submittedAt === 'string' ? parsed.submittedAt : '',
          };
        }
      } catch {
        // Ignore storage access errors
      }
      return null;
    });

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
    try {
      window.localStorage.setItem(STORAGE_FORM_KEY, JSON.stringify(formData));
    } catch {
      // Ignore quota errors
    }
  }, [formData]);

  useEffect(() => {
    try {
      if (submittedRecord) {
        window.localStorage.setItem(
          STORAGE_SUBMITTED_KEY,
          JSON.stringify(submittedRecord)
        );
      }
    } catch {
      // Ignore quota errors
    }
  }, [submittedRecord]);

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
        />
      </main>
    </div>
  );
}
