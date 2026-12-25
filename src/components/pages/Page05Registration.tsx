import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Edit3,
  Lightbulb,
  Loader2,
  LogOut,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DEPARTMENTS,
  ICONIC_TITLE_SUGGESTIONS,
  QUOTE_PROMPT_SECTIONS,
} from '../../data/eventContent';
import {
  isGoogleSheetsConfigured,
  submitRegistrationToSheet,
} from '../../services/googleSheets';
import { MAX_GUESTS, saveMyRegistration } from '../../services/registrations';
import { compressPhotoForFirestore } from '../../utils/imageCompression';
import type {
  RegistrationFormData,
  SubmittedRegistration,
  ValidationErrors,
} from '../../types/magazine';
import { PageFolioHeader } from '../MagazineChrome';

interface Page05RegistrationProps {
  formData: RegistrationFormData;
  onChangeField: <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => void;
  submittedRecord: SubmittedRegistration | null;
  onSubmitSuccess: (record: SubmittedRegistration) => void;
  onViewPass: () => void;
  authReady: boolean;
  user: User | null;
  isSigningIn: boolean;
  isLoadingRecord: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

type TouchedFields = Partial<Record<keyof RegistrationFormData, boolean>>;

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29V6.62H1.29A11.98 11.98 0 0 0 0 12c0 1.93.46 3.77 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function parseGuestCount(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_GUESTS) return 0;
  return parsed;
}

function validateField<K extends keyof RegistrationFormData>(
  key: K,
  value: RegistrationFormData[K],
  formData?: RegistrationFormData
): string | undefined {
  if (key === 'fullName') {
    const trimmed = String(value).trim();
    if (!trimmed) return 'Vui lòng nhập họ và tên.';
    if (trimmed.length < 2) return 'Nhập tối thiểu 2 ký tự.';
  }
  if (key === 'department') {
    if (!String(value).trim()) return 'Vui lòng chọn phòng ban.';
  }
  if (key === 'attendance') {
    if (!value) return 'Vui lòng xác nhận tham dự.';
  }
  if (key === 'guestCount' && formData?.attendance === 'yes') {
    const trimmed = String(value).trim();
    if (trimmed !== '') {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_GUESTS) {
        return `Nhập số từ 0 đến ${MAX_GUESTS}.`;
      }
    }
  }
  if (key === 'declineReason' && formData?.attendance === 'no') {
    const trimmed = String(value).trim();
    if (!trimmed) return 'Vui lòng nhập lí do không thể tham dự.';
  }
  return undefined;
}

function matchesPromptLine(line: string, starter: string): boolean {
  const trimmedLine = line.trim();
  const trimmedStarter = starter.trim();
  if (!trimmedLine || !trimmedStarter) return false;
  if (trimmedLine === trimmedStarter) return true;

  const startsWithEllipsis = trimmedStarter.startsWith('...');
  const endsWithEllipsis = trimmedStarter.endsWith('...');
  const parts = trimmedStarter.split('...').filter((part) => part.length > 0);
  if (parts.length === 0) return false;

  let searchIndex = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = i === 0 && !startsWithEllipsis ? parts[i].trimStart() : parts[i];
    if (i === 0 && !startsWithEllipsis) {
      if (!trimmedLine.startsWith(part)) return false;
      searchIndex = part.length;
    } else {
      const idx = trimmedLine.indexOf(part, searchIndex);
      if (idx === -1) return false;
      searchIndex = idx + part.length;
    }
  }

  if (!endsWithEllipsis) {
    const lastPart = parts[parts.length - 1].trimEnd();
    if (!trimmedLine.endsWith(lastPart)) return false;
  }

  return true;
}

function getMatchedPromptIds(text: string): string[] {
  const lines = text.split('\n');
  const matched: string[] = [];
  for (const section of QUOTE_PROMPT_SECTIONS) {
    for (const q of section.questions) {
      if (lines.some((line) => matchesPromptLine(line, q.starter))) {
        matched.push(q.id);
      }
    }
  }
  return matched;
}

export function Page05Registration({
  formData,
  onChangeField,
  submittedRecord,
  onSubmitSuccess,
  onViewPass,
  authReady,
  user,
  isSigningIn,
  isLoadingRecord,
  authError,
  onSignIn,
  onSignOut,
}: Page05RegistrationProps) {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'reserving' | 'issuing'>('reserving');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSuccessView, setShowSuccessView] = useState<boolean>(
    submittedRecord !== null
  );
  const [focusedField, setFocusedField] = useState<keyof RegistrationFormData | null>(
    null
  );
  const [focusedGuestIndex, setFocusedGuestIndex] = useState<number | null>(null);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [showQuoteModal, setShowQuoteModal] = useState(false);
  const [modalDraft, setModalDraft] = useState('');
  const [usedPromptIds, setUsedPromptIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const quoteTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const modalDraftRef = useRef<HTMLTextAreaElement | null>(null);
  const stageTimerRef = useRef<number | null>(null);
  const formBodyRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const prevRecordPassIdRef = useRef<string | null>(submittedRecord?.passId ?? null);

  useEffect(() => {
    if (!showQuoteModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowQuoteModal(false);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [showQuoteModal]);

  useEffect(() => {
    const nextPassId = submittedRecord?.passId ?? null;
    if (nextPassId && nextPassId !== prevRecordPassIdRef.current) {
      setShowSuccessView(true);
    } else if (!nextPassId) {
      setShowSuccessView(false);
      setErrors({});
      setTouched({});
      setSubmitError(null);
      setPhotoSizeKb(null);
      setShowQuoteModal(false);
    }
    prevRecordPassIdRef.current = nextPassId;
  }, [submittedRecord]);

  const handleOpenQuoteModal = () => {
    const initialDraft = formData.signatureQuote;
    setModalDraft(initialDraft);
    setUsedPromptIds(getMatchedPromptIds(initialDraft));
    setShowQuoteModal(true);
  };

  const handleTogglePromptStarter = (promptId: string, starter: string) => {
    const cleanStarter = starter.trimEnd();
    const isAlreadyUsed = usedPromptIds.includes(promptId);

    if (isAlreadyUsed) {
      setUsedPromptIds((prev) => prev.filter((id) => id !== promptId));
      setModalDraft((prev) => {
        const lines = prev.split('\n');
        let removed = false;
        const remaining = lines.filter((line) => {
          if (!removed && matchesPromptLine(line, cleanStarter)) {
            removed = true;
            return false;
          }
          return true;
        });
        return remaining.join('\n').replace(/^\n+|\n+$/g, '');
      });
      return;
    }

    setUsedPromptIds((prev) => [...prev, promptId]);
    setModalDraft((prev) => {
      const next = prev.trim()
        ? `${prev.trimEnd()}\n${cleanStarter}`
        : cleanStarter;
      return next.slice(0, 500);
    });
    window.setTimeout(() => {
      const el = modalDraftRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 40);
  };

  const handleApplyModalDraft = () => {
    handleUpdate('signatureQuote', modalDraft.slice(0, 500));
    setShowQuoteModal(false);
    window.setTimeout(() => {
      const el = quoteTextareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 60);
  };

  const scrollFormToBottom = () => {
    if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const el = formBodyRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
      }
      scrollTimerRef.current = null;
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (stageTimerRef.current !== null) window.clearTimeout(stageTimerRef.current);
      if (scrollTimerRef.current !== null) window.clearTimeout(scrollTimerRef.current);
    };
  }, []);

  const stopFlipDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  const requiredTotal = formData.attendance === 'no' ? 4 : 3;
  const requiredCompleted =
    (formData.fullName.trim().length >= 2 ? 1 : 0) +
    (formData.department.trim() ? 1 : 0) +
    (formData.attendance ? 1 : 0) +
    (formData.attendance === 'no' && formData.declineReason.trim() ? 1 : 0);

  const handleBlur = (key: keyof RegistrationFormData) => {
    setFocusedField((prev) => (prev === key ? null : prev));
    setTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateField(key, formData[key], formData);
    setErrors((prev) => ({ ...prev, [key]: err }));
  };

  const handleUpdate = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => {
    const nextForm = { ...formData, [key]: value };
    onChangeField(key, value);
    if (submitError) setSubmitError(null);
    if (key === 'attendance') {
      setErrors((prev) => ({
        ...prev,
        attendance: undefined,
        guestCount: undefined,
        guestNames: undefined,
        declineReason: undefined,
      }));
      scrollFormToBottom();
      return;
    }
    if (key === 'guestCount') {
      if (parseGuestCount(String(value)) > parseGuestCount(formData.guestCount)) {
        scrollFormToBottom();
      }
    }
    if (touched[key] || errors[key]) {
      const err = validateField(key, value, nextForm);
      setErrors((prev) => ({ ...prev, [key]: err }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isCompressingPhoto || !user) return;
    setSubmitError(null);

    const fieldsToValidate: (keyof RegistrationFormData)[] = [
      'fullName',
      'department',
      'attendance',
    ];
    if (formData.attendance === 'yes') fieldsToValidate.push('guestCount');
    if (formData.attendance === 'no') fieldsToValidate.push('declineReason');

    setTouched((prev) => ({
      ...prev,
      fullName: true,
      department: true,
      attendance: true,
      guestCount: formData.attendance === 'yes',
      declineReason: formData.attendance === 'no',
    }));

    const nextErrors: ValidationErrors = {};
    fieldsToValidate.forEach((key) => {
      const err = validateField(key, formData[key], formData);
      if (err) nextErrors[key] = err;
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitStage('reserving');

    if (stageTimerRef.current !== null) window.clearTimeout(stageTimerRef.current);
    stageTimerRef.current = window.setTimeout(() => setSubmitStage('issuing'), 520);

    try {
      const saved = await saveMyRegistration({
        user,
        formData,
        existingRecord: submittedRecord,
      });

      if (isGoogleSheetsConfigured()) {
        // Best-effort mirror copy to Google Sheets; Firestore remains the source of truth.
        void submitRegistrationToSheet(saved);
      }

      onSubmitSuccess(saved);
      setShowSuccessView(true);
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('Quota exceeded')
          ? 'Hệ thống tạm vượt hạn mức lưu trữ hôm nay. Vui lòng thử lại ngày mai.'
          : 'Không thể lưu đăng ký lên hệ thống. Vui lòng thử lại.';
      setSubmitError(msg);
    } finally {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      setIsSubmitting(false);
    }
  };

  const activeGuestCount = parseGuestCount(formData.guestCount);
  const isGuestCountValid = !errors.guestCount && activeGuestCount > 0;

  const handleStepGuests = (delta: number) => {
    const next = Math.max(0, Math.min(MAX_GUESTS, activeGuestCount + delta));
    setTouched((prev) => ({ ...prev, guestCount: true }));
    handleUpdate('guestCount', next === 0 ? '' : String(next));
    if (delta > 0 && next > 0) {
      scrollFormToBottom();
    }
  };

  const handleGuestNameChange = (index: number, value: string) => {
    const nextNames = Array.from(
      { length: Math.max(formData.guestNames.length, activeGuestCount, index + 1) },
      (_, i) => (i === index ? value : formData.guestNames[i] ?? '')
    );
    onChangeField('guestNames', nextNames);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrors((prev) => ({ ...prev, photoDataUrl: undefined }));
    setIsCompressingPhoto(true);
    try {
      const { dataUrl, approxBytes } = await compressPhotoForFirestore(file);
      handleUpdate('photoDataUrl', dataUrl);
      setPhotoSizeKb(Math.max(1, Math.round(approxBytes / 1024)));
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Không thể xử lý ảnh. Vui lòng thử ảnh khác.';
      setErrors((prev) => ({ ...prev, photoDataUrl: msg }));
    } finally {
      setIsCompressingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    handleUpdate('photoDataUrl', '');
    setPhotoSizeKb(null);
    setErrors((prev) => ({ ...prev, photoDataUrl: undefined }));
  };

  const estimatedPhotoKb =
    photoSizeKb ??
    (formData.photoDataUrl
      ? Math.max(
          1,
          Math.round(
            ((formData.photoDataUrl.length -
              (formData.photoDataUrl.indexOf(',') + 1)) *
              3) /
              4 /
              1024
          )
        )
      : null);

  const [quickTitles] = useState<string[]>(() => {
    const pool = [...ICONIC_TITLE_SUGGESTIONS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 2);
  });

  return (
    <div className="printed-page page-surface-light flex flex-col p-6">
      <PageFolioHeader pageNumber="03" sectionTitle="Danh Sách VIP" align="right" tone="light" />

      {/* Compact editorial heading + live completion strip */}
      <div className="relative z-10 mt-2.5 flex items-end justify-between gap-3 border-b border-[#081228]/15 pb-2">
        <div className="min-w-0">
          <p className="font-mono text-[9.5px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
            Đăng ký tham gia · Ấn bản 2026
          </p>
          <h2 className="mt-0.5 font-display text-[21px] font-black italic leading-[0.98] ink-headline uppercase">
            TÊN CỦA BẠN
            <br />
            XỨNG ĐÁNG CÓ MẶT.
          </h2>
        </div>

        {authReady && user && !isLoadingRecord && !showSuccessView && (
          <div className="shrink-0 text-right">
            <span className="block font-mono text-[9.5px] tracking-[0.1em] text-[#43536E] tabular-nums">
              {requiredCompleted} / {requiredTotal} hoàn tất
            </span>
            <div className="mt-1 h-[2.5px] w-14 overflow-hidden bg-[#081228]/12">
              <motion.div
                className="h-full bg-[#126BFF]"
                initial={false}
                animate={{ width: `${(requiredCompleted / requiredTotal) * 100}%` }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Verified Google account bar (only when signed in) */}
      {authReady && user && (
        <div
          onPointerDown={stopFlipDrag}
          className="relative z-10 mt-2 flex items-center justify-between gap-2 border-b border-[#081228]/12 bg-white/60 px-2.5 py-1.5 text-[10.5px]"
        >
          <div className="flex min-w-0 items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#126BFF]" />
            <span className="truncate font-mono text-[10px] text-[#16223A]">
              {user.email}
            </span>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-[#43536E] hover:text-[#126BFF] whitespace-nowrap cursor-pointer"
          >
            <LogOut className="h-3 w-3" />
            <span>Đổi tài khoản</span>
          </button>
        </div>
      )}

      <div className="relative z-10 flex min-h-0 flex-1 flex-col pt-2.5">
        <AnimatePresence mode="wait" initial={false}>
          {!authReady || isLoadingRecord ? (
            <motion.div
              key="auth-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center"
            >
              <Loader2 className="h-6 w-6 animate-spin text-[#126BFF]" />
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#43536E] uppercase">
                {!authReady ? 'Đang kết nối...' : 'Đang kiểm tra trạng thái đăng ký...'}
              </p>
            </motion.div>
          ) : !user ? (
            <motion.div
              key="google-signin-gate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onPointerDown={stopFlipDrag}
              className="flex flex-1 flex-col items-center justify-center px-3 text-center"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center border border-[#126BFF]/35 bg-[#126BFF]/8">
                <ShieldCheck className="h-7 w-7 text-[#126BFF]" strokeWidth={2} />
              </div>
              <p className="font-mono text-[9.5px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
                Xác thực thành viên
              </p>
              <h3 className="mt-1.5 font-display text-[22px] font-black italic leading-[1.06] text-[#081228]">
                Mỗi tài khoản,
                <br />
                một suất đăng ký riêng.
              </h3>
              <p className="mt-2.5 max-w-[300px] text-[12px] leading-relaxed text-[#3E4E68]">
                Đăng nhập Google 1 chạm để điền nhanh thông tin, chống trùng lượt đăng ký và xem lại Thẻ Icon trên mọi thiết bị.
              </p>

              <button
                type="button"
                disabled={isSigningIn}
                onClick={onSignIn}
                className="mt-6 flex h-11 w-full max-w-[290px] items-center justify-center gap-2.5 border border-[#081228]/20 bg-white px-4 text-[13px] font-semibold text-[#081228] shadow-[0_8px_20px_-10px_rgba(8,18,40,0.28)] transition-all hover:-translate-y-0.5 hover:border-[#126BFF] hover:shadow-[0_10px_24px_-10px_rgba(18,107,255,0.35)] disabled:translate-y-0 disabled:cursor-wait disabled:opacity-75 cursor-pointer"
              >
                {isSigningIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#126BFF]" />
                    <span>Đang mở đăng nhập Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleMark />
                    <span>Tiếp tục với Google</span>
                  </>
                )}
              </button>

              {authError && (
                <p
                  role="alert"
                  className="mt-3 flex max-w-[300px] items-center justify-center gap-1.5 text-[11px] font-medium text-rose-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{authError}</span>
                </p>
              )}

              <p className="mt-4 font-mono text-[9px] tracking-[0.14em] text-[#6B7A94] uppercase">
                Chỉ dùng email để xác thực RSVP
              </p>
            </motion.div>
          ) : showSuccessView && submittedRecord ? (
            <motion.div
              key="vip-success"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onPointerDown={stopFlipDrag}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              <div
                onWheel={(e) => e.stopPropagation()}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain space-y-3 py-2 pr-0.5"
              >
                <div className="flex flex-col items-center text-center">
                  {submittedRecord.photoDataUrl ? (
                    <div className="mb-3 h-16 w-16 overflow-hidden border border-[#126BFF]/40 bg-white shadow-[0_6px_16px_-8px_rgba(18,107,255,0.4)]">
                      <img
                        src={submittedRecord.photoDataUrl}
                        alt={`Ảnh chân dung ${submittedRecord.fullName}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="mb-3 flex h-14 w-14 items-center justify-center border border-[#126BFF]/35 bg-[#126BFF]/10">
                      <Check className="h-7 w-7 text-[#126BFF]" strokeWidth={2.5} />
                    </div>
                  )}
                  <p className="font-mono text-[10px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
                    Đã xác nhận đăng ký
                  </p>
                  <h3 className="mt-1 font-display text-[21px] font-black italic text-[#081228]">
                    Bạn đã có tên trong danh sách VIP.
                  </h3>
                  <p className="mt-1 max-w-[330px] text-[12px] leading-relaxed text-[#3E4E68]">
                    Chỗ ngồi của bạn đã được lưu trong The Icons Issue 2026. Lật sang Trang 04 để xem thẻ Icon điện tử.
                  </p>
                </div>

                <dl className="divide-y divide-[#081228]/12 border-y border-[#081228]/18 bg-white/65 px-3 text-[12px]">
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                      Khách mời
                    </dt>
                    <dd className="truncate font-display font-bold italic text-[#081228]">
                      {submittedRecord.fullName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                      Phòng ban
                    </dt>
                    <dd className="truncate text-[#16223A]">
                      {submittedRecord.department}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                      Tham dự
                    </dt>
                    <dd className="font-semibold text-[#126BFF]">
                      {submittedRecord.attendance === 'yes'
                        ? 'Tham dự YEP 2026'
                        : 'Gửi lời chúc'}
                    </dd>
                  </div>
                  {submittedRecord.attendance === 'yes' &&
                    (Number(submittedRecord.guestCount) > 0 ||
                      submittedRecord.guestNames.length > 0) && (
                      <div className="flex items-start justify-between gap-3 py-2.5">
                        <dt className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                          Người thân
                        </dt>
                        <dd className="max-w-[240px] text-right text-[#16223A]">
                          {Number(submittedRecord.guestCount) > 0
                            ? `${submittedRecord.guestCount} người`
                            : ''}
                          {Number(submittedRecord.guestCount) > 0 &&
                          submittedRecord.guestNames.length > 0
                            ? ' · '
                            : ''}
                          {submittedRecord.guestNames.join(', ')}
                        </dd>
                      </div>
                    )}
                  {submittedRecord.attendance === 'no' &&
                    submittedRecord.declineReason && (
                      <div className="flex items-start justify-between gap-3 py-2.5">
                        <dt className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                          Lí do
                        </dt>
                        <dd className="max-w-[230px] text-right text-[#16223A]">
                          {submittedRecord.declineReason}
                        </dd>
                      </div>
                    )}
                  {submittedRecord.iconicTitle && (
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                        Danh hiệu Icon
                      </dt>
                      <dd className="truncate font-display italic text-[#16223A]">
                        &ldquo;{submittedRecord.iconicTitle}&rdquo;
                      </dd>
                    </div>
                  )}
                  {submittedRecord.email && (
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="shrink-0 font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                        Email
                      </dt>
                      <dd className="truncate font-mono text-[10.5px] text-[#16223A]">
                        {submittedRecord.email}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 py-2.5">
                    <dt className="font-mono text-[10px] tracking-[0.16em] text-[#4D5D78] uppercase">
                      Mã thẻ
                    </dt>
                    <dd className="font-mono text-[11px] font-semibold tracking-[0.1em] text-[#081228] tabular-nums">
                      {submittedRecord.passId}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="shrink-0 flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSuccessView(false)}
                  className="flex h-11 items-center justify-center gap-1.5 border border-[#081228]/22 bg-white px-4 text-[12px] font-medium text-[#16223A] transition-colors hover:border-[#081228]/50 hover:text-[#081228] whitespace-nowrap cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Chỉnh sửa</span>
                </button>

                <button
                  type="button"
                  onClick={onViewPass}
                  className="group flex h-11 flex-1 items-center justify-center gap-2 bg-[#126BFF] px-4 font-display text-[11.5px] font-extrabold italic tracking-[0.1em] text-white uppercase shadow-[0_8px_20px_-8px_rgba(18,107,255,0.55)] transition-all hover:-translate-y-0.5 hover:bg-[#0D59DB] whitespace-nowrap cursor-pointer"
                >
                  <span>Xem Thẻ Icon</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.form
              key="vip-form"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={handleSubmit}
              onPointerDown={stopFlipDrag}
              noValidate
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              {/* Scrollable form body keeps the submit button permanently visible */}
              <div
                ref={formBodyRef}
                onWheel={(e) => e.stopPropagation()}
                onPointerDown={stopFlipDrag}
                className="min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain pb-2 pr-0.5"
              >
                {/* Row 1: Full Name */}
                <div>
                  <label
                    htmlFor="icon-fullname"
                    className={`mb-0.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.15em] uppercase ${
                      focusedField === 'fullName' ? 'text-[#081228]' : 'text-[#3A4A66]'
                    }`}
                  >
                    <span>
                      Họ và tên <span className="text-[#126BFF]">*</span>
                    </span>
                    {submittedRecord && (
                      <button
                        type="button"
                        onClick={() => setShowSuccessView(true)}
                        className="font-sans text-[10px] font-medium normal-case tracking-normal text-[#126BFF] underline underline-offset-2 hover:text-[#081228] cursor-pointer"
                      >
                        Xem xác nhận
                      </button>
                    )}
                  </label>
                  <div className="relative">
                    <input
                      id="icon-fullname"
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      value={formData.fullName}
                      onFocus={() => setFocusedField('fullName')}
                      onBlur={() => handleBlur('fullName')}
                      onChange={(e) => handleUpdate('fullName', e.target.value)}
                      placeholder="VD: Nguyễn Văn A"
                      className={`h-[36px] w-full border bg-white/90 px-3 text-[12.5px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                        errors.fullName
                          ? 'border-rose-600/75'
                          : focusedField === 'fullName'
                          ? 'border-[#126BFF]'
                          : 'border-[#081228]/16'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                        focusedField === 'fullName' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-0.5 flex h-[13px] items-center gap-1 text-[9.5px] font-medium text-rose-700">
                    {errors.fullName && (
                      <>
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{errors.fullName}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Row 2: Department (full width after removing phone field) */}
                <div>
                  <label
                    htmlFor="icon-department"
                    className={`mb-0.5 block text-[10px] font-semibold tracking-[0.15em] uppercase ${
                      focusedField === 'department' ? 'text-[#081228]' : 'text-[#3A4A66]'
                    }`}
                  >
                    Phòng ban <span className="text-[#126BFF]">*</span>
                  </label>
                  <div className="relative">
                    <select
                      id="icon-department"
                      value={formData.department}
                      onFocus={() => setFocusedField('department')}
                      onBlur={() => handleBlur('department')}
                      onChange={(e) => handleUpdate('department', e.target.value)}
                      className={`h-[36px] w-full appearance-none border bg-white/90 pl-3 pr-8 text-[12.5px] text-[#081228] transition-all focus:bg-white focus:outline-none ${
                        errors.department
                          ? 'border-rose-600/75'
                          : focusedField === 'department'
                          ? 'border-[#126BFF]'
                          : 'border-[#081228]/16'
                      }`}
                    >
                      <option value="" className="bg-white text-[#64748B]">
                        Chọn phòng ban...
                      </option>
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept} className="bg-white text-[#081228]">
                          {dept}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4D5D78]" />
                    <span
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                        focusedField === 'department' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-0.5 flex h-[13px] items-center gap-1 text-[9.5px] font-medium text-rose-700">
                    {errors.department && (
                      <>
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{errors.department}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Row 2.5: Optional Portrait Upload for Invitation Card */}
                <div className="border-t border-[#081228]/12 pt-2">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                    <label
                      htmlFor="icon-photo-upload"
                      className="font-semibold tracking-[0.15em] text-[#3A4A66] uppercase"
                    >
                      Ảnh chân dung{' '}
                      <span className="font-mono text-[8.5px] text-[#6B7A94]">Tùy chọn</span>
                    </label>
                    {formData.photoDataUrl && estimatedPhotoKb !== null && (
                      <span className="font-mono text-[8.5px] text-[#126BFF] tabular-nums">
                        Đã tối ưu · ~{estimatedPhotoKb} KB
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 border border-[#081228]/16 bg-white/85 p-2">
                    <div className="relative flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden border border-[#081228]/15 bg-[#F4F3EF]">
                      {isCompressingPhoto ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#126BFF]" />
                      ) : formData.photoDataUrl ? (
                        <img
                          src={formData.photoDataUrl}
                          alt="Xem trước ảnh chân dung"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Camera className="h-4 w-4 text-[#6B7A94]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <input
                        ref={fileInputRef}
                        id="icon-photo-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handlePhotoSelect}
                        className="sr-only"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isCompressingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="flex h-[28px] items-center gap-1.5 border border-[#081228]/20 bg-white px-2.5 text-[11px] font-medium text-[#081228] transition-colors hover:border-[#126BFF] hover:text-[#126BFF] disabled:cursor-wait disabled:opacity-60 whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="h-3 w-3 shrink-0" />
                          <span>
                            {isCompressingPhoto
                              ? 'Đang nén ảnh...'
                              : formData.photoDataUrl
                              ? 'Đổi ảnh'
                              : 'Tải ảnh lên'}
                          </span>
                        </button>
                        {formData.photoDataUrl && !isCompressingPhoto && (
                          <button
                            type="button"
                            onClick={handleRemovePhoto}
                            aria-label="Xóa ảnh đã chọn"
                            className="flex h-[28px] items-center gap-1 border border-[#081228]/14 bg-white px-2 text-[10.5px] text-[#4D5D78] transition-colors hover:border-rose-500/50 hover:text-rose-700 whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3 shrink-0" />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>
                      <p className="mt-1 text-[9.5px] leading-tight text-[#6B7A94]">
                        Hỗ trợ JPG / PNG / WebP
                      </p>
                    </div>
                  </div>

                  {errors.photoDataUrl && (
                    <p className="mt-0.5 flex items-center gap-1 text-[9.5px] font-medium text-rose-700">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span className="truncate">{errors.photoDataUrl}</span>
                    </p>
                  )}
                </div>

                {/* Row 3: Optional Iconic Title */}
                <div className="border-t border-[#081228]/12 pt-2">
                  <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px]">
                    <label
                      htmlFor="icon-title"
                      className={`font-semibold tracking-[0.15em] uppercase ${
                        focusedField === 'iconicTitle' ? 'text-[#081228]' : 'text-[#3A4A66]'
                      }`}
                    >
                      Danh hiệu Icon <span className="font-mono text-[8.5px] text-[#6B7A94]">Tự phong</span>
                    </label>
                    <div className="flex items-center gap-2 text-[9.5px]">
                      {quickTitles.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleUpdate('iconicTitle', t)}
                          className="text-[#43536E] underline decoration-[#126BFF]/35 underline-offset-2 hover:text-[#126BFF] cursor-pointer"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="relative">
                    <input
                      id="icon-title"
                      type="text"
                      maxLength={80}
                      value={formData.iconicTitle}
                      onFocus={() => setFocusedField('iconicTitle')}
                      onBlur={() => handleBlur('iconicTitle')}
                      onChange={(e) => handleUpdate('iconicTitle', e.target.value)}
                      placeholder="VD: Kiến trúc sư đêm khuya"
                      className={`h-[36px] w-full border bg-white/90 px-3 text-[12.5px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                        focusedField === 'iconicTitle'
                          ? 'border-[#126BFF]'
                          : 'border-[#081228]/16'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                        focusedField === 'iconicTitle' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Row 4: Optional Signature Quote */}
                <div className="pt-1.5">
                  <div className="mb-0.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="icon-quote"
                      className={`text-[10px] font-semibold tracking-[0.15em] uppercase ${
                        focusedField === 'signatureQuote' ? 'text-[#081228]' : 'text-[#3A4A66]'
                      }`}
                    >
                      Một chút chia sẻ{' '}
                      <span className="font-mono text-[8.5px] text-[#6B7A94]">Tùy chọn</span>
                    </label>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleOpenQuoteModal}
                        className="flex items-center gap-1 text-[10px] font-medium text-[#126BFF] underline decoration-[#126BFF]/40 underline-offset-2 transition-colors hover:text-[#081228] hover:decoration-[#081228]/50 whitespace-nowrap cursor-pointer"
                      >
                        <Lightbulb className="h-3 w-3 shrink-0" />
                        <span>Gợi ý</span>
                      </button>
                      <span className="font-mono text-[9px] text-[#6B7A94] tabular-nums">
                        {formData.signatureQuote.length}/500
                      </span>
                    </div>
                  </div>
                  <div className="relative">
                    <textarea
                      ref={quoteTextareaRef}
                      id="icon-quote"
                      rows={3}
                      maxLength={500}
                      value={formData.signatureQuote}
                      onFocus={() => setFocusedField('signatureQuote')}
                      onBlur={() => handleBlur('signatureQuote')}
                      onChange={(e) => handleUpdate('signatureQuote', e.target.value)}
                      placeholder="Đôi dòng tâm sự về hành trình 2026..."
                      className={`h-[46px] w-full resize-none border bg-white/90 px-3 py-1.5 text-[12px] leading-snug text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                        focusedField === 'signatureQuote'
                          ? 'border-[#126BFF]'
                          : 'border-[#081228]/16'
                      }`}
                    />
                    <span
                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                        focusedField === 'signatureQuote' ? 'scale-x-100' : 'scale-x-0'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                {/* Row 5: Attendance Cards */}
                <fieldset className="border-t border-[#081228]/12 pt-2">
                  <legend className="mb-1 text-[10px] font-semibold tracking-[0.15em] text-[#3A4A66] uppercase">
                    Xác nhận tham dự <span className="text-[#126BFF]">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`flex h-[52px] cursor-pointer items-center gap-2.5 border px-3 transition-all ${
                        formData.attendance === 'yes'
                          ? 'border-[#126BFF] bg-[#126BFF]/[0.07]'
                          : 'border-[#081228]/16 bg-white/85 hover:border-[#081228]/38'
                      }`}
                    >
                      <input
                        type="radio"
                        name="attendance"
                        value="yes"
                        checked={formData.attendance === 'yes'}
                        onChange={() => {
                          setTouched((prev) => ({ ...prev, attendance: true }));
                          handleUpdate('attendance', 'yes');
                        }}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center border ${
                          formData.attendance === 'yes'
                            ? 'border-[#126BFF] bg-[#126BFF] text-white'
                            : 'border-[#081228]/20 text-[#4D5D78]'
                        }`}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-[11.5px] font-extrabold italic leading-tight text-[#081228]">
                          Có, tham dự
                        </span>
                        <span className="block truncate text-[10px] text-[#4D5D78]">
                          Giữ chỗ giúp tôi
                        </span>
                      </span>
                    </label>

                    <label
                      className={`flex h-[52px] cursor-pointer items-center gap-2.5 border px-3 transition-all ${
                        formData.attendance === 'no'
                          ? 'border-[#126BFF] bg-[#126BFF]/[0.07]'
                          : 'border-[#081228]/16 bg-white/85 hover:border-[#081228]/38'
                      }`}
                    >
                      <input
                        type="radio"
                        name="attendance"
                        value="no"
                        checked={formData.attendance === 'no'}
                        onChange={() => {
                          setTouched((prev) => ({ ...prev, attendance: true }));
                          handleUpdate('attendance', 'no');
                        }}
                        className="sr-only"
                      />
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center border ${
                          formData.attendance === 'no'
                            ? 'border-[#126BFF] bg-[#126BFF] text-white'
                            : 'border-[#081228]/20 text-[#4D5D78]'
                        }`}
                      >
                        <UserX className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-[11.5px] font-extrabold italic leading-tight text-[#081228]">
                          Không thể dự
                        </span>
                        <span className="block truncate text-[10px] text-[#4D5D78]">
                          Gửi lời chúc
                        </span>
                      </span>
                    </label>
                  </div>
                  <p className="mt-0.5 flex h-[13px] items-center gap-1 text-[9.5px] font-medium text-rose-700">
                    {errors.attendance && (
                      <>
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{errors.attendance}</span>
                      </>
                    )}
                  </p>
                </fieldset>

                {/* Row 6: Conditional fields based on attendance */}
                <AnimatePresence initial={false} mode="wait">
                  {formData.attendance === 'yes' && (
                    <motion.div
                      key="attending-guests"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#081228]/12 pt-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <label
                              htmlFor="icon-guest-count"
                              className={`block text-[10px] font-semibold tracking-[0.14em] uppercase ${
                                focusedField === 'guestCount'
                                  ? 'text-[#081228]'
                                  : 'text-[#3A4A66]'
                              }`}
                            >
                              Người thân đi cùng
                            </label>
                            <p className="font-mono text-[8.5px] text-[#6B7A94]">
                              {isGuestCountValid
                                ? `Nhập tên ${activeGuestCount} người (nếu có)`
                                : `Tối đa ${MAX_GUESTS} người`}
                            </p>
                          </div>

                          <div className="flex items-center">
                            <button
                              type="button"
                              aria-label="Giảm số người thân"
                              disabled={activeGuestCount <= 0}
                              onClick={() => handleStepGuests(-1)}
                              className="flex h-[30px] w-[30px] items-center justify-center border border-[#081228]/18 bg-white/90 text-[#16223A] transition-colors hover:border-[#126BFF] hover:text-[#126BFF] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <div className="relative">
                              <input
                                id="icon-guest-count"
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={MAX_GUESTS}
                                step={1}
                                value={formData.guestCount}
                                onFocus={() => setFocusedField('guestCount')}
                                onBlur={() => handleBlur('guestCount')}
                                onChange={(e) => handleUpdate('guestCount', e.target.value)}
                                placeholder="0"
                                className={`h-[30px] w-11 appearance-none border-y bg-white/95 text-center text-[12.5px] font-semibold text-[#081228] tabular-nums placeholder:text-[#7A889E] focus:bg-white focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                                  errors.guestCount
                                    ? 'border-rose-600/75'
                                    : focusedField === 'guestCount'
                                    ? 'border-[#126BFF]'
                                    : 'border-[#081228]/18'
                                }`}
                              />
                              <span
                                className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                                  focusedField === 'guestCount' ? 'scale-x-100' : 'scale-x-0'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                            <button
                              type="button"
                              aria-label="Tăng số người thân"
                              disabled={activeGuestCount >= MAX_GUESTS}
                              onClick={() => handleStepGuests(1)}
                              className="flex h-[30px] w-[30px] items-center justify-center border border-[#081228]/18 bg-white/90 text-[#16223A] transition-colors hover:border-[#126BFF] hover:text-[#126BFF] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {errors.guestCount && (
                          <p className="mt-1 flex items-center gap-1 text-[9.5px] font-medium text-rose-700">
                            <AlertCircle className="h-3 w-3 shrink-0" />
                            <span className="truncate">{errors.guestCount}</span>
                          </p>
                        )}

                        {isGuestCountValid && (
                          <div className="mt-1.5">
                            <div
                              className={`grid gap-1.5 ${
                                activeGuestCount === 1 ? 'grid-cols-1' : 'grid-cols-2'
                              }`}
                            >
                              {Array.from({ length: activeGuestCount }, (_, idx) => {
                                const inputId = `icon-guest-name-${idx}`;
                                const isFocused = focusedGuestIndex === idx;
                                return (
                                  <div key={inputId} className="relative">
                                    <label htmlFor={inputId} className="sr-only">
                                      Tên người thân {idx + 1}
                                    </label>
                                    <span
                                      className={`pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 font-mono text-[9px] font-semibold tabular-nums ${
                                        isFocused ? 'text-[#126BFF]' : 'text-[#6B7A94]'
                                      }`}
                                      aria-hidden="true"
                                    >
                                      {String(idx + 1).padStart(2, '0')}
                                    </span>
                                    <input
                                      id={inputId}
                                      type="text"
                                      maxLength={80}
                                      value={formData.guestNames[idx] ?? ''}
                                      onFocus={() => setFocusedGuestIndex(idx)}
                                      onBlur={() =>
                                        setFocusedGuestIndex((prev) =>
                                          prev === idx ? null : prev
                                        )
                                      }
                                      onChange={(e) =>
                                        handleGuestNameChange(idx, e.target.value)
                                      }
                                      placeholder={`Tên người thân ${idx + 1}`}
                                      className={`h-[32px] w-full border bg-white/90 pl-7 pr-2 text-[12px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                                        isFocused
                                          ? 'border-[#126BFF]'
                                          : 'border-[#081228]/16'
                                      }`}
                                    />
                                    <span
                                      className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                                        isFocused ? 'scale-x-100' : 'scale-x-0'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {formData.attendance === 'no' && (
                    <motion.div
                      key="decline-reason"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="border-t border-[#081228]/12 pt-2">
                        <label
                          htmlFor="icon-decline-reason"
                          className={`mb-0.5 flex items-center justify-between text-[10px] font-semibold tracking-[0.15em] uppercase ${
                            focusedField === 'declineReason'
                              ? 'text-[#081228]'
                              : 'text-[#3A4A66]'
                          }`}
                        >
                          <span>
                            Lí do không thể tham dự <span className="text-[#126BFF]">*</span>
                          </span>
                          <span className="font-mono text-[8.5px] text-[#6B7A94] tabular-nums">
                            {formData.declineReason.length} / 160
                          </span>
                        </label>
                        <div className="relative">
                          <textarea
                            id="icon-decline-reason"
                            rows={2}
                            maxLength={160}
                            value={formData.declineReason}
                            onFocus={() => setFocusedField('declineReason')}
                            onBlur={() => handleBlur('declineReason')}
                            onChange={(e) => handleUpdate('declineReason', e.target.value)}
                            placeholder="VD: Trùng lịch công tác, việc gia đình..."
                            className={`h-[44px] w-full resize-none border bg-white/90 px-3 py-1.5 text-[12px] leading-snug text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                              errors.declineReason
                                ? 'border-rose-600/75'
                                : focusedField === 'declineReason'
                                ? 'border-[#126BFF]'
                                : 'border-[#081228]/16'
                            }`}
                          />
                          <span
                            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                              focusedField === 'declineReason' ? 'scale-x-100' : 'scale-x-0'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mt-0.5 flex h-[13px] items-center gap-1 text-[9.5px] font-medium text-rose-700">
                          {errors.declineReason && (
                            <>
                              <AlertCircle className="h-3 w-3 shrink-0" />
                              <span className="truncate">{errors.declineReason}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Submit Button — pinned below scrollable form body */}
              <div className="shrink-0 border-t border-[#081228]/14 pt-2.5">
                {submitError && (
                  <p
                    role="alert"
                    className="mb-2 flex items-center gap-1.5 border border-rose-600/35 bg-rose-50 px-2.5 py-1.5 text-[10.5px] font-medium text-rose-700"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{submitError}</span>
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressingPhoto}
                  className="group flex h-10 w-full items-center justify-center gap-2 bg-[#126BFF] px-4 font-display text-xs font-extrabold italic tracking-[0.12em] text-white uppercase shadow-[0_8px_20px_-8px_rgba(18,107,255,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0D59DB] disabled:translate-y-0 disabled:cursor-wait disabled:opacity-85 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>
                        {submitStage === 'reserving'
                          ? 'Đang giữ chỗ...'
                          : 'Đang phát hành thẻ Icon...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        {submittedRecord ? 'Lưu & Cập Nhật' : 'Xác Nhận Tham Dự'}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showQuoteModal && (
              <motion.div
                key="quote-prompt-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setShowQuoteModal(false)}
                onPointerDown={stopFlipDrag}
                onWheel={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="quote-prompt-title"
                className="fixed inset-0 z-[100] flex items-center justify-center bg-[#081228]/45 p-3 sm:p-4 backdrop-blur-[2px]"
              >
                <motion.div
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative flex max-h-[88dvh] w-full max-w-[540px] flex-col overflow-hidden border border-[#081228]/20 border-t-[3px] border-t-[#126BFF] bg-[#F4F3EF] shadow-[0_24px_60px_-16px_rgba(8,18,40,0.45)]"
                >
                  <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#081228]/14 bg-white px-5 py-3.5">
                    <div>
                      <p className="font-mono text-[9.5px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
                        Gợi ý chia sẻ · 2026
                      </p>
                      <h3
                        id="quote-prompt-title"
                        className="mt-0.5 font-display text-[18px] font-black italic leading-tight text-[#081228]"
                      >
                        Ghép câu chuyện từ từng phần gợi ý
                      </h3>
                      <p className="mt-1 text-[11.5px] leading-snug text-[#43536E]">
                        Nếu bí văn quá thì hãy dùng các câu hỏi dưới đây như một sự trợ giúp nhé. Chọn 1–2 gợi ý ở mỗi phần để ghép thành đoạn chia sẻ hoàn chỉnh rồi chỉnh sửa ngay bên dưới.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowQuoteModal(false)}
                      aria-label="Đóng hộp gợi ý"
                      className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#081228]/15 bg-white text-[#43536E] transition-colors hover:border-[#126BFF] hover:text-[#126BFF] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Scrollable sectioned prompt cards */}
                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4">
                    {QUOTE_PROMPT_SECTIONS.map((section) => {
                      const pickedInSection = section.questions.filter((q) =>
                        usedPromptIds.includes(q.id)
                      ).length;

                      return (
                        <section key={section.id} className="space-y-1.5">
                          <div className="flex items-baseline justify-between gap-2 border-b border-[#081228]/14 pb-1">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#126BFF] tabular-nums">
                                PHẦN {section.index}
                              </span>
                              <h4 className="font-display text-[13.5px] font-extrabold italic text-[#081228]">
                                {section.title}
                              </h4>
                            </div>
                            <span className="font-mono text-[9px] text-[#6B7A94] tabular-nums">
                              {pickedInSection > 0
                                ? `Đã chọn ${pickedInSection} ý`
                                : section.subtitle}
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            {section.questions.map((item) => {
                              const isUsed = usedPromptIds.includes(item.id);
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  aria-pressed={isUsed}
                                  onClick={() =>
                                    handleTogglePromptStarter(item.id, item.starter)
                                  }
                                  className={`group flex w-full items-start gap-2.5 border px-3 py-2 text-left transition-all cursor-pointer ${
                                    isUsed
                                      ? 'border-[#126BFF]/60 bg-[#126BFF]/[0.06]'
                                      : 'border-[#081228]/14 bg-white hover:border-[#126BFF] hover:bg-[#126BFF]/[0.03]'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border text-[10px] transition-colors ${
                                      isUsed
                                        ? 'border-[#126BFF] bg-[#126BFF] text-white'
                                        : 'border-[#081228]/20 text-[#6B7A94] group-hover:border-[#126BFF] group-hover:text-[#126BFF]'
                                    }`}
                                  >
                                    {isUsed ? (
                                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                                    ) : (
                                      <Plus className="h-2.5 w-2.5" />
                                    )}
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[12px] font-medium leading-snug text-[#081228]">
                                      {item.question}
                                    </span>
                                    <span className="mt-0.5 block font-mono text-[9px] text-[#6B7A94]">
                                      {isUsed ? 'Bấm để bỏ gợi ý này' : `+ “${item.starter}”`}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                  </div>

                  {/* Pinned inline composer so users can assemble and tweak before applying */}
                  <div className="shrink-0 border-t border-[#081228]/16 bg-white px-4 py-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label
                        htmlFor="modal-quote-draft"
                        className="text-[10px] font-semibold tracking-[0.14em] text-[#3A4A66] uppercase"
                      >
                        Đoạn chia sẻ của bạn
                      </label>
                      <div className="flex items-center gap-3">
                        {modalDraft.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setModalDraft('');
                              setUsedPromptIds([]);
                            }}
                            className="text-[10px] font-medium text-[#6B7A94] hover:text-rose-700 cursor-pointer"
                          >
                            Xóa nháp
                          </button>
                        )}
                        <span className="font-mono text-[9px] text-[#6B7A94] tabular-nums">
                          {modalDraft.length}/500
                        </span>
                      </div>
                    </div>

                    <textarea
                      ref={modalDraftRef}
                      id="modal-quote-draft"
                      rows={3}
                      maxLength={500}
                      value={modalDraft}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setModalDraft(nextVal);
                        setUsedPromptIds(getMatchedPromptIds(nextVal));
                      }}
                      placeholder="Bấm chọn 1–2 câu hỏi ở từng phần phía trên để ghép ý hoặc tự viết tại đây..."
                      className="w-full resize-none border border-[#081228]/18 bg-[#F4F3EF]/55 px-3 py-2 text-[12px] leading-snug text-[#081228] placeholder:text-[#7A889E] focus:border-[#126BFF] focus:bg-white focus:outline-none"
                    />

                    <div className="mt-2.5 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowQuoteModal(false)}
                        className="h-9 border border-[#081228]/20 bg-white px-3.5 text-[12px] font-medium text-[#16223A] transition-colors hover:border-[#081228]/50 hover:text-[#081228] cursor-pointer"
                      >
                        Đóng
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyModalDraft}
                        className="flex h-9 items-center gap-1.5 bg-[#126BFF] px-4 font-display text-[11px] font-extrabold italic tracking-[0.1em] text-white uppercase shadow-[0_6px_16px_-6px_rgba(18,107,255,0.55)] transition-colors hover:bg-[#0D59DB] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Đưa vào form</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
