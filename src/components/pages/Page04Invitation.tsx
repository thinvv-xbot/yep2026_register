import { ArrowRight } from 'lucide-react';
import { EDITORIAL_ASSETS } from '../../data/editorialAssets';
import { INVITATION_COPY } from '../../data/eventContent';
import {
  EditorialPortrait,
  PageFolioHeader,
  PixelAccent,
} from '../MagazineChrome';

interface Page04InvitationProps {
  onJoinClub: () => void;
}

export function Page04Invitation({ onJoinClub }: Page04InvitationProps) {
  return (
    <div className="printed-page page-surface flex flex-col p-6">
      <PageFolioHeader pageNumber="04" sectionTitle="Thư Mời" align="left" />

      <div className="mt-4 flex flex-1 flex-col justify-between">
        {/* Headline */}
        <div>
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#35B8FF] uppercase">
            Thư mời riêng · Quyền lợi VIP
          </p>
          <h2 className="mt-1 font-display text-[31px] font-black italic leading-[0.98] chrome-headline uppercase">
            {INVITATION_COPY.headline}
          </h2>
        </div>

        {/* Fixed editorial split matching the uploaded invitation poster */}
        <div className="grid h-[380px] grid-cols-12 items-stretch gap-4">
          <div className="relative col-span-5 flex flex-col">
            <div className="pointer-events-none relative z-20 -mb-5 -ml-1 flex flex-col items-start gap-1">
              <span className="inline-block -rotate-[2.5deg] bg-gradient-to-r from-white to-[#CBE7FF] px-2.5 py-0.5 font-display text-[10px] font-extrabold italic tracking-[0.05em] text-[#050D2C] shadow-[0_6px_16px_rgba(18,107,255,0.45)] whitespace-nowrap">
                TRÂN TRỌNG KÍNH MỜI
              </span>
              <span className="ml-2 inline-block -rotate-[2deg] bg-gradient-to-r from-[#EBF6FF] to-[#A8DCFF] px-2.5 py-0.5 font-display text-[10px] font-extrabold italic tracking-[0.05em] text-[#050D2C] shadow-[0_6px_16px_rgba(18,107,255,0.45)] whitespace-nowrap">
                ĐẾN DỰ CÙNG XBOT
              </span>
            </div>
            <EditorialPortrait
              asset={EDITORIAL_ASSETS.invitationPortrait}
              className="min-h-0 flex-1 w-full"
            />
          </div>

          <div className="col-span-7 flex flex-col justify-between py-1">
            <div className="space-y-3 text-[12.5px] leading-[1.62] text-[#E6F1FF]/92">
              <p className="font-medium text-white">{INVITATION_COPY.intro}</p>
              <p className="text-[#D4E8FF]/85">{INVITATION_COPY.body}</p>
            </div>

            <div className="space-y-2.5 border-t border-[#35B8FF]/22 pt-3">
              {INVITATION_COPY.highlights.map((item) => (
                <div
                  key={item.index}
                  className="flex items-baseline justify-between gap-2 border-b border-[#35B8FF]/16 pb-2 text-[11.5px]"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[10px] text-[#35B8FF] tabular-nums">
                      {item.index}.
                    </span>
                    <span className="font-display font-bold italic tracking-[0.04em] text-white uppercase whitespace-nowrap">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#A8DCFF]/85 text-right">
                    {item.detail}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <PixelAccent />
            </div>
          </div>
        </div>

        {/* Bottom CTA row */}
        <div className="flex items-center justify-between gap-3 border-t border-[#35B8FF]/20 pt-3">
          <p className="text-[11px] text-[#A8DCFF]/85">
            Trang sau: giữ chỗ trên danh sách khách mời.
          </p>
          <button
            type="button"
            onClick={onJoinClub}
            className="group flex h-11 items-center justify-center gap-2 border border-[#74C8FF] bg-gradient-to-r from-[#126BFF] to-[#35B8FF] px-4 font-display text-[11px] font-extrabold italic tracking-[0.09em] text-white uppercase shadow-[0_0_20px_rgba(18,107,255,0.58)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(53,184,255,0.8)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Gia Nhập Icons Club</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </div>
    </div>
  );
}
