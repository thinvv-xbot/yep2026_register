import { ArrowRight, Send } from 'lucide-react';
import { EDITORIAL_ASSETS } from '../../data/editorialAssets';
import { EVENT_CONFIG } from '../../data/eventContent';
import {
  Barcode,
  EditorialPortrait,
  OrbitalSwoosh,
  PixelAccent,
  SegmentedBars,
} from '../MagazineChrome';

interface Page01CoverProps {
  onOpenIssue: () => void;
}

export function Page01Cover({ onOpenIssue }: Page01CoverProps) {
  return (
    <div className="printed-page page-surface flex flex-col p-6">
      {/* Subtle diagonal studio light sheen across matte-satin cover */}
      <div
        className="pointer-events-none absolute -right-12 -top-8 h-[1px] w-[135%] rotate-[36deg]"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(196,216,240,0.42) 50%, rgba(242,246,252,0.55) 62%, transparent)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-16 -left-20 h-56 w-56 rounded-full opacity-18 blur-[72px]"
        style={{ background: '#126BFF' }}
        aria-hidden="true"
      />

      {/* Left-edge segmented accent bars from reference */}
      <SegmentedBars className="absolute left-3 top-[112px] z-10" />

      {/* Top masthead bar */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.2em] text-[#B4C6DE]">
            <span className="font-mono tabular-nums">{EVENT_CONFIG.edition}</span>
            <span aria-hidden="true">·</span>
            <span>{EVENT_CONFIG.editionLabel}</span>
          </div>
          <h1 className="mt-0.5 font-display text-[26px] font-black italic leading-none tracking-[0.04em] text-[#F2F5FA]">
            {EVENT_CONFIG.magazineTitle}
          </h1>
        </div>
        <Barcode compact className="shrink-0" />
      </div>

      {/* Kicker + Orbital Headline */}
      <div className="relative z-10 mt-3.5 pl-6">
        <div className="mb-1 flex items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#B4C6DE]/60 text-[#F2F5FA]">
            <Send className="h-2.5 w-2.5 -rotate-12" />
          </span>
          <span className="text-[11px] font-semibold tracking-[0.06em] text-[#DCE6F4]">
            Bộ sưu tập · YEP 2026
          </span>
        </div>

        <div className="relative pt-1 pb-1.5">
          <OrbitalSwoosh className="absolute -inset-x-3 -top-2 h-[122%] w-[108%]" />
          <p className="relative z-10 font-display text-[46px] font-black italic leading-[0.93] tracking-[0.01em] chrome-headline uppercase">
            THE ICONS
            <br />
            ISSUE
          </p>
        </div>
      </div>

      {/* Main focal cover composition */}
      <div className="relative z-10 mt-3 grid min-h-0 flex-1 grid-cols-12 gap-4">
        {/* Left: Luminous neon frame portrait echoing reference */}
        <div className="relative col-span-6 flex min-h-0 flex-col">
          <div className="pointer-events-none relative z-20 -mb-5 -ml-1 flex flex-col items-start gap-1">
            <span className="inline-block -rotate-[2.5deg] bg-[#F4F6FA] px-2.5 py-0.5 font-display text-[10px] font-extrabold italic tracking-[0.05em] text-[#071026] shadow-[0_6px_14px_rgba(2,6,18,0.45)] whitespace-nowrap">
              AI CŨNG CÓ CÂU CHUYỆN
            </span>
            <span className="ml-3 inline-block -rotate-[2deg] bg-[#D8E5F5] px-2.5 py-0.5 font-display text-[10px] font-extrabold italic tracking-[0.05em] text-[#071026] shadow-[0_6px_14px_rgba(2,6,18,0.45)] whitespace-nowrap">
              MỘT NGƯỜI LÊN BÌA
            </span>
          </div>

          <EditorialPortrait
            asset={EDITORIAL_ASSETS.coverPortrait}
            className="min-h-0 flex-1 w-full"
          />
        </div>

        {/* Right: Concise teasers + hollow 2026 + CTA */}
        <div className="relative col-span-6 flex min-h-0 flex-col justify-between py-1">
          <div className="space-y-4">
            <div className="flex items-start gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#BFD4EC]/38 bg-white/[0.04] font-display text-sm font-bold text-[#F2F5FA]">
                1
              </span>
              <div>
                <p className="font-display text-xs font-extrabold italic tracking-[0.08em] text-[#F2F5FA] uppercase">
                  Bên Trong Ấn Bản
                </p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#B4C6DE]/88">
                  Gặp gỡ gương mặt và dấu ấn làm nên 2026.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#BFD4EC]/38 bg-white/[0.04] font-display text-sm font-bold text-[#F2F5FA]">
                2
              </span>
              <div>
                <p className="font-display text-xs font-extrabold italic tracking-[0.08em] text-[#F2F5FA] uppercase">
                  Thẻ Icon Của Bạn
                </p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#B4C6DE]/88">
                  Xác nhận RSVP bên trong để nhận thẻ VIP.
                </p>
              </div>
            </div>

            <div className="flex justify-end pr-1">
              <PixelAccent />
            </div>
          </div>

          <div className="pointer-events-none select-none text-right leading-[0.86]">
            <div className="font-display text-[34px] font-black italic tracking-[0.06em] outline-display">
              YEP
            </div>
            <div className="font-display text-[52px] font-black italic tracking-[0.02em] outline-display tabular-nums">
              2026
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenIssue}
            className="group flex h-11 w-full items-center justify-center gap-2 border border-[#7AB4F8]/55 bg-[#126BFF] px-3 font-display text-xs font-extrabold italic tracking-[0.12em] text-[#F7FAFF] uppercase shadow-[0_8px_22px_-8px_rgba(18,107,255,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1E75FF] whitespace-nowrap cursor-pointer"
          >
            <span>Mở Ấn Bản</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>

      {/* Footer line */}
      <div className="relative z-10 mt-3 flex items-center justify-between border-t border-[#BFD4EC]/20 pt-2 text-[9.5px] font-medium tracking-[0.14em] text-[#B4C6DE]/78">
        <span>YEAR END PARTY · ẤN BẢN SƯU TẦM</span>
        <span className="font-mono tabular-nums">01 / 04</span>
      </div>
    </div>
  );
}
