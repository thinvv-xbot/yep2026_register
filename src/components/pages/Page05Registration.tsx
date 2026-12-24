import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Edit3,
  Loader2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DEPARTMENTS, ICONIC_TITLE_SUGGESTIONS } from '../../data/eventContent';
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
}

type TouchedFields = Partial<Record<keyof RegistrationFormData, boolean>>;

function generatePassId(name: string): string {
  const clean = name.trim().toUpperCase().replace(/[^A-Z]/g, '');
  const prefix = (clean.slice(0, 2) || 'IC').padEnd(2, 'X');
  const hash = Array.from(name.trim()).reduce(
    (acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 9000,
    1000
  );
  return `XBT-2026-${prefix}${String(1000 + hash).slice(0, 4)}`;
}

function validateField<K extends keyof RegistrationFormData>(
  key: K,
  value: RegistrationFormData[K]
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
  if (key === 'phone') {
    const trimmed = String(value).trim();
    if (trimmed && trimmed.replace(/\D/g, '').length < 7) {
      return 'Kiểm tra lại số hoặc để trống.';
    }
  }
  return undefined;
}

export function Page05Registration({
  formData,
  onChangeField,
  submittedRecord,
  onSubmitSuccess,
  onViewPass,
}: Page05RegistrationProps) {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'reserving' | 'issuing'>('reserving');
  const [showSuccessView, setShowSuccessView] = useState<boolean>(
    submittedRecord !== null
  );
  const [focusedField, setFocusedField] = useState<keyof RegistrationFormData | null>(
    null
  );
  const submitTimerRef = useRef<number | null>(null);
  const stageTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) window.clearTimeout(submitTimerRef.current);
      if (stageTimerRef.current !== null) window.clearTimeout(stageTimerRef.current);
    };
  }, []);

  const stopFlipDrag = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  const requiredCompleted =
    (formData.fullName.trim().length >= 2 ? 1 : 0) +
    (formData.department.trim() ? 1 : 0) +
    (formData.attendance ? 1 : 0);

  const handleBlur = (key: keyof RegistrationFormData) => {
    setFocusedField((prev) => (prev === key ? null : prev));
    setTouched((prev) => ({ ...prev, [key]: true }));
    const err = validateField(key, formData[key]);
    setErrors((prev) => ({ ...prev, [key]: err }));
  };

  const handleUpdate = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => {
    onChangeField(key, value);
    if (touched[key] || errors[key]) {
      const err = validateField(key, value);
      setErrors((prev) => ({ ...prev, [key]: err }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setTouched({ fullName: true, department: true, attendance: true, phone: true });
    const nextErrors: ValidationErrors = {};
    (['fullName', 'department', 'attendance', 'phone'] as const).forEach((key) => {
      const err = validateField(key, formData[key]);
      if (err) nextErrors[key] = err;
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitStage('reserving');

    stageTimerRef.current = window.setTimeout(() => setSubmitStage('issuing'), 520);

    submitTimerRef.current = window.setTimeout(() => {
      const passId =
        submittedRecord &&
        submittedRecord.fullName.trim().toLowerCase() ===
          formData.fullName.trim().toLowerCase()
          ? submittedRecord.passId
          : generatePassId(formData.fullName);

      onSubmitSuccess({
        ...formData,
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        iconicTitle: formData.iconicTitle.trim(),
        signatureQuote: formData.signatureQuote.trim(),
        passId,
        submittedAt: new Date().toISOString(),
      });
      setIsSubmitting(false);
      setShowSuccessView(true);
    }, 1050);
  };

  const quickTitles = ICONIC_TITLE_SUGGESTIONS.slice(0, 2);

  return (
    <div className="printed-page page-surface-light flex flex-col p-6">
      <PageFolioHeader pageNumber="03" sectionTitle="Danh Sách VIP" align="right" tone="light" />

      {/* Compact editorial heading + live completion strip */}
      <div className="relative z-10 mt-3 flex items-end justify-between gap-3 border-b border-[#081228]/15 pb-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[9.5px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
            Đăng ký RSVP · Ấn bản 2026
          </p>
          <h2 className="mt-0.5 font-display text-[22px] font-black italic leading-[0.98] ink-headline uppercase">
            TÊN CỦA BẠN
            <br />
            XỨNG ĐÁNG CÓ MẶT.
          </h2>
        </div>

        {!showSuccessView && (
          <div className="shrink-0 text-right">
            <span className="block font-mono text-[9.5px] tracking-[0.1em] text-[#43536E] tabular-nums">
              {requiredCompleted} / 3 hoàn tất
            </span>
            <div className="mt-1 h-[2.5px] w-14 overflow-hidden bg-[#081228]/12">
              <motion.div
                className="h-full bg-[#126BFF]"
                initial={false}
                animate={{ width: `${(requiredCompleted / 3) * 100}%` }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col pt-3">
        <AnimatePresence mode="wait" initial={false}>
          {showSuccessView && submittedRecord ? (
            <motion.div
              key="vip-success"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              onPointerDown={stopFlipDrag}
              className="flex flex-1 flex-col justify-between"
            >
              <div className="my-auto space-y-4">
                <div className="flex flex-col items-center text-center">
                  <div className="mb-3 flex h-14 w-14 items-center justify-center border border-[#126BFF]/35 bg-[#126BFF]/10">
                    <Check className="h-7 w-7 text-[#126BFF]" strokeWidth={2.5} />
                  </div>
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

              <div className="flex gap-2.5 pt-2">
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
              className="flex flex-1 flex-col justify-between"
            >
              {/* Fixed-height grid slots keep zero layout shift even when all errors show */}
              <div className="space-y-1">
                {/* Row 1: Full Name */}
                <div>
                  <label
                    htmlFor="icon-fullname"
                    className={`mb-1 flex items-center justify-between text-[10px] font-semibold tracking-[0.15em] uppercase ${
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
                      value={formData.fullName}
                      onFocus={() => setFocusedField('fullName')}
                      onBlur={() => handleBlur('fullName')}
                      onChange={(e) => handleUpdate('fullName', e.target.value)}
                      placeholder="VD: Nguyễn Minh Anh"
                      className={`h-[40px] w-full border bg-white/90 px-3 text-[13px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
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
                  <p className="mt-0.5 flex h-[15px] items-center gap-1 text-[10px] font-medium text-rose-700">
                    {errors.fullName && (
                      <>
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{errors.fullName}</span>
                      </>
                    )}
                  </p>
                </div>

                {/* Row 2: Department & Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="icon-department"
                      className={`mb-1 block text-[10px] font-semibold tracking-[0.15em] uppercase ${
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
                        className={`h-[40px] w-full appearance-none border bg-white/90 pl-2.5 pr-7 text-[12.5px] text-[#081228] transition-all focus:bg-white focus:outline-none ${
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
                      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4D5D78]" />
                      <span
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                          focusedField === 'department' ? 'scale-x-100' : 'scale-x-0'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 flex h-[15px] items-center gap-1 text-[10px] font-medium text-rose-700">
                      {errors.department && (
                        <>
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span className="truncate">{errors.department}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="icon-phone"
                      className={`mb-1 flex items-center justify-between text-[10px] font-semibold tracking-[0.15em] uppercase ${
                        focusedField === 'phone' ? 'text-[#081228]' : 'text-[#3A4A66]'
                      }`}
                    >
                      <span>Số điện thoại</span>
                      <span className="font-mono text-[8.5px] text-[#6B7A94]">Tùy chọn</span>
                    </label>
                    <div className="relative">
                      <input
                        id="icon-phone"
                        type="tel"
                        autoComplete="tel"
                        value={formData.phone}
                        onFocus={() => setFocusedField('phone')}
                        onBlur={() => handleBlur('phone')}
                        onChange={(e) => handleUpdate('phone', e.target.value)}
                        placeholder="090 123 4567"
                        className={`h-[40px] w-full border bg-white/90 px-2.5 text-[12.5px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
                          errors.phone
                            ? 'border-rose-600/75'
                            : focusedField === 'phone'
                            ? 'border-[#126BFF]'
                            : 'border-[#081228]/16'
                        }`}
                      />
                      <span
                        className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-center bg-[#126BFF] transition-transform duration-200 ${
                          focusedField === 'phone' ? 'scale-x-100' : 'scale-x-0'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-0.5 flex h-[15px] items-center gap-1 text-[10px] font-medium text-rose-700">
                      {errors.phone && (
                        <>
                          <AlertCircle className="h-3 w-3 shrink-0" />
                          <span className="truncate">{errors.phone}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Row 3: Attendance Cards */}
                <fieldset className="border-t border-[#081228]/12 pt-2.5">
                  <legend className="mb-1.5 text-[10px] font-semibold tracking-[0.15em] text-[#3A4A66] uppercase">
                    Xác nhận tham dự <span className="text-[#126BFF]">*</span>
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`flex h-[58px] cursor-pointer items-center gap-2.5 border px-3 transition-all ${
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
                      className={`flex h-[58px] cursor-pointer items-center gap-2.5 border px-3 transition-all ${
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
                  <p className="mt-0.5 flex h-[15px] items-center gap-1 text-[10px] font-medium text-rose-700">
                    {errors.attendance && (
                      <>
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{errors.attendance}</span>
                      </>
                    )}
                  </p>
                </fieldset>

                {/* Row 4: Optional Iconic Title */}
                <div className="border-t border-[#081228]/12 pt-2.5">
                  <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                    <label
                      htmlFor="icon-title"
                      className={`font-semibold tracking-[0.15em] uppercase ${
                        focusedField === 'iconicTitle' ? 'text-[#081228]' : 'text-[#3A4A66]'
                      }`}
                    >
                      Danh hiệu Icon <span className="font-mono text-[8.5px] text-[#6B7A94]">Tùy chọn</span>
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
                      value={formData.iconicTitle}
                      onFocus={() => setFocusedField('iconicTitle')}
                      onBlur={() => handleBlur('iconicTitle')}
                      onChange={(e) => handleUpdate('iconicTitle', e.target.value)}
                      placeholder="VD: Kiến trúc sư đêm khuya"
                      className={`h-[38px] w-full border bg-white/90 px-3 text-[12.5px] text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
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

                {/* Row 5: Optional Signature Quote */}
                <div className="pt-2">
                  <label
                    htmlFor="icon-quote"
                    className={`mb-1 flex items-center justify-between text-[10px] font-semibold tracking-[0.15em] uppercase ${
                      focusedField === 'signatureQuote' ? 'text-[#081228]' : 'text-[#3A4A66]'
                    }`}
                  >
                    <span>
                      Câu nói ấn tượng <span className="font-mono text-[8.5px] text-[#6B7A94]">Tùy chọn</span>
                    </span>
                    <span className="font-mono text-[9px] text-[#6B7A94] tabular-nums">
                      {formData.signatureQuote.length} / 120
                    </span>
                  </label>
                  <div className="relative">
                    <textarea
                      id="icon-quote"
                      rows={2}
                      maxLength={120}
                      value={formData.signatureQuote}
                      onFocus={() => setFocusedField('signatureQuote')}
                      onBlur={() => handleBlur('signatureQuote')}
                      onChange={(e) => handleUpdate('signatureQuote', e.target.value)}
                      placeholder="Một câu ngắn tóm gọn hành trình 2026..."
                      className={`h-[56px] w-full resize-none border bg-white/90 px-3 py-2 text-[12px] leading-snug text-[#081228] placeholder:text-[#7A889E] transition-all focus:bg-white focus:outline-none ${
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
              </div>

              {/* Submit Button */}
              <div className="border-t border-[#081228]/14 pt-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-11 w-full items-center justify-center gap-2 bg-[#126BFF] px-4 font-display text-xs font-extrabold italic tracking-[0.12em] text-white uppercase shadow-[0_8px_20px_-8px_rgba(18,107,255,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#0D59DB] disabled:translate-y-0 disabled:cursor-wait disabled:opacity-85 cursor-pointer"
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
    </div>
  );
}
