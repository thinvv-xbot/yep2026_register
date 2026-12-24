import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Edit3, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { EVENT_CONFIG } from '../../data/eventContent';
import type { SubmittedRegistration } from '../../types/magazine';
import { Barcode, PageFolioHeader, PixelAccent } from '../MagazineChrome';

interface Page06BackCoverProps {
  submittedRecord: SubmittedRegistration | null;
  onEditRegistration: () => void;
  onBackToCover: () => void;
}

function MatrixQrEmblem({ seed }: { seed: string }) {
  const cells: boolean[] = [];
  const size = 9;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inCorner =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      if (inCorner) {
        const isBorder =
          r === 0 ||
          r === 2 ||
          r === size - 1 ||
          r === size - 3 ||
          c === 0 ||
          c === 2 ||
          c === size - 1 ||
          c === size - 3;
        const isCenter =
          (r === 1 && c === 1) ||
          (r === 1 && c === size - 2) ||
          (r === size - 2 && c === 1);
        cells.push(isBorder || isCenter);
      } else {
        const code = seed.charCodeAt((r * size + c) % seed.length);
        cells.push((code + r * 7 + c * 13) % 2 === 0);
      }
    }
  }

  return (
    <div
      className="grid shrink-0 grid-cols-9 gap-[1.5px] border border-[#35B8FF]/55 bg-[#040d2d] p-1.5"
      aria-label="Mã xác thực thẻ hậu trường"
    >
      {cells.map((filled, idx) => (
        <span
          key={idx}
          className={`h-1.5 w-1.5 ${filled ? 'bg-[#D6EEFF]' : 'bg-[#126BFF]/18'}`}
        />
      ))}
    </div>
  );
}

export function Page06BackCover({
  submittedRecord,
  onEditRegistration,
  onBackToCover,
}: Page06BackCoverProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 8, y: px * 10 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <div className="printed-page page-surface flex flex-col p-6">
      <div
        className="pointer-events-none absolute -left-16 top-20 h-48 w-48 rounded-full opacity-16 blur-[72px]"
        style={{ background: '#126BFF' }}
        aria-hidden="true"
      />

      <PageFolioHeader pageNumber="04" sectionTitle="Bìa Sau · Thẻ Icon" align="left" />

      <div className="relative z-10 mt-4 flex flex-1 flex-col justify-between">
        {/* Heading */}
        <div>
          {submittedRecord ? (
            <div className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.14em] text-[#9CC4EE] uppercase">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#126BFF]" />
              <span>Đã xác nhận đăng ký</span>
            </div>
          ) : (
            <p className="font-mono text-[10px] tracking-[0.22em] text-[#8FB4E0] uppercase">
              Thẻ hậu trường VIP
            </p>
          )}
          <h2 className="font-display text-[29px] font-black italic leading-[0.98] chrome-headline uppercase">
            {submittedRecord
              ? 'BẠN CHÍNH THỨC CÓ MẶT TRONG ẤN BẢN.'
              : 'THẺ ICON ĐANG CHỜ BẠN.'}
          </h2>
        </div>

        {/* Centerpiece Futuristic Digital ICON PASS */}
        {submittedRecord ? (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div
              onMouseMove={handleMove}
              onMouseLeave={resetTilt}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                transition: 'transform 220ms ease-out',
              }}
              className="pass-sheen neon-frame relative overflow-hidden p-5"
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(135deg, #0b246c 0%, #051138 46%, #0d328a 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-40 blur-[36px]"
                style={{ background: '#35B8FF' }}
              />

              <div className="relative z-10 flex flex-col gap-3.5">
                <div className="flex items-start justify-between gap-2 border-b border-[#74C8FF]/25 pb-2.5">
                  <div>
                    <p className="font-display text-xs font-black italic tracking-[0.08em] text-white">
                      {EVENT_CONFIG.magazineTitle}
                    </p>
                    <p className="font-mono text-[9px] tracking-[0.2em] text-[#A8DCFF]">
                      THE ICONS ISSUE 2026
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[9px] tracking-[0.18em] text-[#74C8FF]">
                      HẠNG THẺ
                    </span>
                    <span className="font-display text-[11px] font-black italic tracking-[0.08em] text-white">
                      ICON MEMBER
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[9.5px] tracking-[0.18em] text-[#A8DCFF]/75 uppercase">
                      Khách mời danh dự
                    </p>
                    <p className="mt-0.5 truncate font-display text-[24px] font-black italic leading-tight text-white neon-text-glow">
                      {submittedRecord.fullName}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] font-medium text-[#D6EBFF]">
                      {submittedRecord.department} ·{' '}
                      {submittedRecord.attendance === 'yes'
                        ? Number(submittedRecord.guestCount) > 0
                          ? `Tham dự (+${submittedRecord.guestCount} người thân)`
                          : 'Tham dự'
                        : 'Không tham dự'}
                    </p>
                    {submittedRecord.iconicTitle && (
                      <p className="mt-1.5 truncate font-display text-[12px] font-bold italic tracking-[0.04em] text-[#74C8FF]">
                        &ldquo;{submittedRecord.iconicTitle}&rdquo;
                      </p>
                    )}
                  </div>
                  <MatrixQrEmblem seed={submittedRecord.passId} />
                </div>

                {submittedRecord.signatureQuote && (
                  <p className="line-clamp-2 border-t border-[#74C8FF]/20 pt-2 text-[11px] italic text-[#E1F0FF]/85">
                    &ldquo;{submittedRecord.signatureQuote}&rdquo;
                  </p>
                )}

                <div className="flex items-end justify-between gap-2 border-t border-[#74C8FF]/25 pt-2.5">
                  <div>
                    <span className="block font-mono text-[8.5px] tracking-[0.18em] text-[#A8DCFF]/70 uppercase">
                      Mã thẻ
                    </span>
                    <span className="font-mono text-[11.5px] font-semibold tracking-[0.1em] text-white tabular-nums">
                      {submittedRecord.passId}
                    </span>
                  </div>
                  <Barcode digits={submittedRecord.passId} compact />
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="neon-frame-subtle flex flex-col items-center justify-center gap-3.5 bg-white/[0.03] px-6 py-10 text-center">
            <PixelAccent />
            <p className="font-display text-base font-extrabold italic tracking-[0.06em] text-[#F2F5FA] uppercase">
              Chưa Có Thông Tin Đăng Ký
            </p>
            <p className="max-w-[290px] text-[12.5px] leading-relaxed text-[#B4C6DE]/88">
              Hoàn tất biểu mẫu RSVP ở Trang 03 để nhận thẻ ICON MEMBER hậu trường của riêng bạn.
            </p>
            <button
              type="button"
              onClick={onEditRegistration}
              className="mt-1 flex h-11 items-center justify-center gap-2 border border-[#7AB4F8]/55 bg-[#126BFF] px-5 font-display text-xs font-extrabold italic tracking-[0.1em] text-[#F7FAFF] uppercase shadow-[0_8px_20px_-8px_rgba(18,107,255,0.52)] transition-colors hover:bg-[#1E75FF] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Về Trang 03</span>
            </button>
          </div>
        )}

        {/* Closing line & actions */}
        <div className="space-y-3 border-t border-[#BFD4EC]/20 pt-3">
          <p className="text-center font-display text-[12.5px] font-extrabold italic tracking-[0.14em] text-[#B4C6DE] uppercase">
            Ánh Đèn Sân Khấu Đang Chờ Bạn.
          </p>

          <div className="flex items-center justify-between gap-2">
            {submittedRecord ? (
              <button
                type="button"
                onClick={onEditRegistration}
                className="flex h-10 items-center justify-center gap-1.5 border border-[#BFD4EC]/28 bg-white/[0.04] px-3.5 text-[11.5px] font-medium text-[#D6E3F4] transition-colors hover:border-[#BFD4EC]/55 hover:text-white whitespace-nowrap cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Chỉnh sửa</span>
              </button>
            ) : (
              <span className="font-mono text-[10px] text-[#B4C6DE]/70 tabular-nums">
                04 / 04
              </span>
            )}

            <button
              type="button"
              onClick={onBackToCover}
              className="flex h-10 items-center justify-center gap-1.5 border border-[#BFD4EC]/28 bg-white/[0.04] px-3.5 text-[11.5px] font-medium text-[#D6E3F4] transition-colors hover:border-[#BFD4EC]/55 hover:text-white whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Về trang bìa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
