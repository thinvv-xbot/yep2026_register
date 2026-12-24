import { EDITORIAL_ASSETS } from '../../data/editorialAssets';
import { EDITORS_NOTE } from '../../data/eventContent';
import { PageFolioHeader, PixelAccent, StageCrowdScene } from '../MagazineChrome';

export function Page02EditorsNote() {
  const featureAsset = EDITORIAL_ASSETS.editorsNoteFeature;

  return (
    <div className="printed-page page-surface-light flex flex-col p-6">
      <PageFolioHeader pageNumber="02" sectionTitle="Lời Ngỏ" align="left" tone="light" />

      <div className="relative z-10 mt-4 flex flex-1 flex-col justify-between">
        {/* Headline Block */}
        <div>
          <p className="font-mono text-[10px] font-medium tracking-[0.22em] text-[#126BFF] uppercase">
            Lời mở đầu · Ấn bản thường niên
          </p>
          <h2 className="mt-1 font-display text-[35px] font-black italic leading-[0.96] tracking-[0.01em] ink-headline uppercase">
            {EDITORS_NOTE.headline}
          </h2>
          <p className="mt-1.5 text-[13px] font-medium text-[#3E4E68]">
            {EDITORS_NOTE.subhead}
          </p>
        </div>

        {/* Large Editorial Feature Photograph */}
        <figure>
          <StageCrowdScene
            variant="stage"
            tone="light"
            asset={featureAsset}
            className="h-[208px] w-full"
          >
            <div className="absolute inset-x-0 top-3 flex items-center justify-between px-4 text-[9.5px] font-mono tracking-[0.18em] text-[#DCE8F6]/90 uppercase">
              <span>Khung ảnh 01</span>
              <span>
                {featureAsset.src ? '365 Ngày' : 'Chờ ảnh tập thể'}
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-3.5 px-4">
              <p className="font-display text-[17px] font-extrabold italic tracking-[0.04em] text-[#F5F8FC] drop-shadow-[0_2px_10px_rgba(4,9,23,0.85)]">
                Từ hành trình thời gian đến đích đến.
              </p>
            </div>
          </StageCrowdScene>
          <figcaption className="mt-1.5 flex items-center justify-between text-[10.5px] italic text-[#4D5D78]">
            <span>{EDITORS_NOTE.figCaption}</span>
            <PixelAccent tone="light" className="shrink-0" />
          </figcaption>
        </figure>

        {/* Concise two-column editorial essay */}
        <div className="grid grid-cols-2 gap-4 text-[12px] leading-[1.64] text-[#16223A]/88">
          <p className="first-letter:float-left first-letter:mr-2 first-letter:mt-0.5 first-letter:font-display first-letter:text-[32px] first-letter:font-black first-letter:italic first-letter:leading-none first-letter:text-[#126BFF]">
            {EDITORS_NOTE.paragraphs[0]}
          </p>
          <p>{EDITORS_NOTE.paragraphs[1]}</p>
        </div>

        {/* Hairline pull quote */}
        <div className="border-y border-[#081228]/16 py-3 text-center">
          <blockquote className="font-display text-[14px] font-semibold italic leading-snug text-[#0B1836]">
            &ldquo;{EDITORS_NOTE.pullQuote}&rdquo;
          </blockquote>
        </div>

        {/* Sign-off */}
        <div className="flex items-end justify-between border-t border-[#081228]/12 pt-2.5">
          <div>
            <p className="font-display text-[12.5px] font-extrabold italic tracking-[0.06em] text-[#081228]">
              {EDITORS_NOTE.signOff}
            </p>
            <p className="text-[10.5px] text-[#4D5D78]">{EDITORS_NOTE.signOffMeta}</p>
          </div>
          <span className="font-mono text-[10px] tracking-[0.18em] text-[#4D5D78] tabular-nums">
            02 / 04
          </span>
        </div>
      </div>
    </div>
  );
}
