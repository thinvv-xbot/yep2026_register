import type { User } from 'firebase/auth';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  TOTAL_SPREADS,
  type RegistrationFormData,
  type SubmittedRegistration,
} from '../types/magazine';
import {
  MOBILE_FLIP_DURATION_MS,
  MobileMagazine,
} from './MobileMagazine';
import { Page01Cover } from './pages/Page01Cover';
import { Page02EditorsNote } from './pages/Page02EditorsNote';
import { Page05Registration } from './pages/Page05Registration';
import { Page06BackCover } from './pages/Page06BackCover';

export { MOBILE_FLIP_DURATION_MS };
export const PAGE_W = 480;
export const PAGE_H = 660;
export const SPREAD_W = PAGE_W * 2; // 960

export const DESKTOP_FLIP_DURATION_MS = 920;

const PAPER_EASE: [number, number, number, number] = [0.32, 0.08, 0.24, 1];

interface InteractiveMagazineProps {
  isDesktop: boolean;
  spreadIndex: number; // 0..2 for desktop
  mobilePage: number; // 0..3 for mobile/tablet
  isFlipping: boolean;
  onGoToPage: (pageIndex: number, options?: { immediate?: boolean }) => void;
  onNext: () => void;
  onPrev: () => void;
  formData: RegistrationFormData;
  onChangeField: <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K]
  ) => void;
  submittedRecord: SubmittedRegistration | null;
  onSubmitSuccess: (record: SubmittedRegistration) => void;
  authReady: boolean;
  user: User | null;
  isSigningIn: boolean;
  isLoadingRecord: boolean;
  authError: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

interface ActiveFlipState {
  sheetId: number;
  fromSpread: number;
  toSpread: number;
  direction: 'forward' | 'backward';
  runId: number;
}

export function InteractiveMagazine({
  isDesktop,
  spreadIndex,
  mobilePage,
  isFlipping,
  onGoToPage,
  onNext,
  onPrev,
  formData,
  onChangeField,
  submittedRecord,
  onSubmitSuccess,
  authReady,
  user,
  isSigningIn,
  isLoadingRecord,
  authError,
  onSignIn,
  onSignOut,
}: InteractiveMagazineProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const desktopWrapperRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight - 120 : 680,
  });

  const dragStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const runCounterRef = useRef(0);

  const [activeFlip, setActiveFlip] = useState<ActiveFlipState | null>(null);
  const [hoverCorner, setHoverCorner] = useState<'right' | 'left' | null>(null);
  const prevSpreadRef = useRef(spreadIndex);
  const [hasExplored, setHasExplored] = useState<boolean>(false);

  // Continuously observe available viewport space to compute exact fit-to-page scale
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isDesktop]);

  useEffect(() => {
    const prev = prevSpreadRef.current;
    if (prev !== spreadIndex) {
      setHasExplored(true);
      const direction = spreadIndex > prev ? 'forward' : 'backward';
      const sheetId = direction === 'forward' ? spreadIndex - 1 : spreadIndex;
      runCounterRef.current += 1;
      setHoverCorner(null);
      setActiveFlip({
        sheetId,
        fromSpread: prev,
        toSpread: spreadIndex,
        direction,
        runId: runCounterRef.current,
      });
      prevSpreadRef.current = spreadIndex;

      const timer = window.setTimeout(() => {
        setActiveFlip(null);
      }, DESKTOP_FLIP_DURATION_MS);
      return () => window.clearTimeout(timer);
    }
  }, [spreadIndex]);

  // Compute exact proportional fit-to-page scale maximizing full-viewport presence
  // while leaving calm Editorial Studio breathing room and space for cover hint / folio indicator
  const showDesktopHint = isDesktop && !hasExplored && spreadIndex === 0;
  const showMobileHint = !isDesktop && !hasExplored && mobilePage === 0;
  const desktopScale = Math.min(
    (stageSize.w - 88) / SPREAD_W,
    (stageSize.h - (showDesktopHint ? 86 : 56)) / PAGE_H,
    1.36
  );
  const mobileScale = Math.min(
    (stageSize.w - 30) / PAGE_W,
    (stageSize.h - 62) / PAGE_H,
    1.18
  );
  const safeScale = Math.max(0.32, isDesktop ? desktopScale : mobileScale);

  const isInteractiveTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest(
        'input, textarea, select, button, label, a, form, [data-no-swipe]'
      )
    );
  };

  /**
   * Resolves which half/turn zone of the visible centered desktop spread a
   * viewport X/Y coordinate sits inside.
   */
  const resolveTurnZone = (
    clientX: number,
    clientY: number
  ): 'left' | 'right' | null => {
    const wrapper = desktopWrapperRef.current;
    if (!wrapper) return null;
    const rect = wrapper.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;

    if (clientY < rect.top - 8 || clientY > rect.bottom + 8) return null;

    if (spreadIndex === 0) {
      const halfW = (PAGE_W * safeScale) / 2;
      if (clientX >= cx - halfW && clientX <= cx + halfW + 12) return 'right';
      return null;
    }
    if (spreadIndex === TOTAL_SPREADS - 1) {
      const halfW = (PAGE_W * safeScale) / 2;
      if (clientX >= cx - halfW - 12 && clientX <= cx + halfW) return 'left';
      return null;
    }
    const halfSpreadW = rect.width / 2;
    if (clientX < cx - halfSpreadW - 12 || clientX > cx + halfSpreadW + 12) {
      return null;
    }
    return clientX < cx ? 'left' : 'right';
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDesktop || isFlipping || isInteractiveTarget(e.target)) {
      if (hoverCorner !== null) setHoverCorner(null);
      return;
    }
    const zone = resolveTurnZone(e.clientX, e.clientY);
    if (zone !== hoverCorner) setHoverCorner(zone);
  };

  const handleStageMouseLeave = () => {
    if (hoverCorner !== null) setHoverCorner(null);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isFlipping || isInteractiveTarget(e.target)) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragStartRef.current || isFlipping) {
      dragStartRef.current = null;
      return;
    }
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const dt = Math.max(16, performance.now() - dragStartRef.current.time);
    const velocity = Math.abs(dx) / dt;
    dragStartRef.current = null;

    // 1. Direct click turn on non-interactive desktop page zones
    if (
      Math.abs(dx) < 12 &&
      Math.abs(dy) < 12 &&
      !isInteractiveTarget(e.target)
    ) {
      const zone = resolveTurnZone(e.clientX, e.clientY);
      if (zone === 'right' && spreadIndex < TOTAL_SPREADS - 1) {
        setHasExplored(true);
        onNext();
        return;
      }
      if (zone === 'left' && spreadIndex > 0) {
        setHasExplored(true);
        onPrev();
        return;
      }
      return;
    }

    // 2. Horizontal drag turn on desktop
    const isHorizontal = Math.abs(dx) > Math.abs(dy) * 1.25;
    const shouldTurn =
      isHorizontal && (Math.abs(dx) > 48 || (Math.abs(dx) > 26 && velocity > 0.35));

    if (shouldTurn) {
      if (dx < 0 && spreadIndex < TOTAL_SPREADS - 1) {
        onNext();
        return;
      }
      if (dx > 0 && spreadIndex > 0) {
        onPrev();
        return;
      }
    }
  };

  const handlePointerCancel = () => {
    dragStartRef.current = null;
  };

  const pageNodes = [
    <Page01Cover key="p1" onOpenIssue={() => onGoToPage(1)} />,
    <Page02EditorsNote key="p2" />,
    <Page05Registration
      key="p3"
      formData={formData}
      onChangeField={onChangeField}
      submittedRecord={submittedRecord}
      onSubmitSuccess={onSubmitSuccess}
      onViewPass={() => onGoToPage(3)}
      authReady={authReady}
      user={user}
      isSigningIn={isSigningIn}
      isLoadingRecord={isLoadingRecord}
      authError={authError}
      onSignIn={onSignIn}
      onSignOut={onSignOut}
    />,
    <Page06BackCover
      key="p4"
      submittedRecord={submittedRecord}
      onEditRegistration={() => onGoToPage(2)}
      onBackToCover={() => onGoToPage(0)}
    />,
  ];

  // Mobile / Compact Tablet: Dedicated single-page 3D touch page-flip experience
  if (!isDesktop) {
    return (
      <MobileMagazine
        pageIndex={mobilePage}
        pageNodes={pageNodes}
        safeScale={safeScale}
        stageRef={stageRef}
        showOnboardingHint={showMobileHint}
        onCommitPage={(nextPage) => onGoToPage(nextPage, { immediate: true })}
        onFirstExplore={() => setHasExplored(true)}
      />
    );
  }

  // Desktop: Fixed 960x660 (two exact 480x660 pages) proportionally scaled to fit viewport
  const lastSpread = TOTAL_SPREADS - 1;
  const sheets = [
    { id: 0, front: pageNodes[0], back: pageNodes[1] },
    { id: 1, front: pageNodes[2], back: pageNodes[3] },
  ];

  const bookTranslateX =
    spreadIndex === 0 ? '-25%' : spreadIndex === lastSpread ? '25%' : '0%';

  const getSheetZIndex = (idx: number) => {
    if (activeFlip && activeFlip.sheetId === idx) return 45;
    const isFlipped = spreadIndex > idx;
    return isFlipped ? 10 + idx : 30 - idx;
  };

  const revealedRightSheetId =
    activeFlip?.direction === 'forward' ? activeFlip.toSpread : null;
  const landingRightSheetId =
    activeFlip?.direction === 'backward' ? activeFlip.fromSpread : null;
  const revealedLeftSheetId =
    activeFlip?.direction === 'backward' ? activeFlip.toSpread - 1 : null;
  const landingLeftSheetId =
    activeFlip?.direction === 'forward' ? activeFlip.fromSpread - 1 : null;

  const shadowWidth =
    activeFlip !== null
      ? '86%'
      : spreadIndex === 0 || spreadIndex === lastSpread
      ? '46%'
      : '94%';

  const canTurnRight = !isFlipping && spreadIndex < lastSpread;
  const canTurnLeft = !isFlipping && spreadIndex > 0;
  const showLeftEdgeCue = canTurnLeft && hoverCorner === 'left';
  const showRightEdgeCue = canTurnRight && hoverCorner === 'right';
  const visibleHalfW =
    ((spreadIndex === 0 || spreadIndex === lastSpread ? PAGE_W : SPREAD_W) * safeScale) /
    2;

  return (
    <div
      ref={stageRef}
      className="magazine-stage relative flex h-full w-full flex-col items-center justify-center overflow-hidden"
      style={{
        cursor:
          (hoverCorner === 'left' && canTurnLeft) ||
          (hoverCorner === 'right' && canTurnRight)
            ? 'pointer'
            : 'default',
      }}
      onMouseMove={handleStageMouseMove}
      onMouseLeave={handleStageMouseLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
    >
      {/* Scaled wrapper keeping vertical centering crisp with optional cover hint below */}
      <div
        ref={desktopWrapperRef}
        className="relative shrink-0"
        style={{
          width: `${SPREAD_W * safeScale}px`,
          height: `${PAGE_H * safeScale}px`,
        }}
      >
        {/* Subtle floating edge cues aligned exactly beside the visible magazine page */}
        <div
          className={`pointer-events-none absolute top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#1E2430]/12 bg-white/80 text-[#272D3A] shadow-[0_6px_20px_rgba(18,24,38,0.1)] backdrop-blur-sm transition-all duration-200 ${
            showLeftEdgeCue ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
          }`}
          style={{ left: `calc(50% - ${visibleHalfW}px - 56px)` }}
          aria-hidden="true"
        >
          <ChevronLeft className="h-4 w-4" />
        </div>
        <div
          className={`pointer-events-none absolute top-1/2 z-40 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#1E2430]/12 bg-white/80 text-[#272D3A] shadow-[0_6px_20px_rgba(18,24,38,0.1)] backdrop-blur-sm transition-all duration-200 ${
            showRightEdgeCue ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
          }`}
          style={{ left: `calc(50% + ${visibleHalfW}px + 16px)` }}
          aria-hidden="true"
        >
          <ChevronRight className="h-4 w-4" />
        </div>
        <div
          className="magazine-book absolute left-0 top-0 select-none"
          style={{
            transform: `scale(${safeScale}) translateX(${bookTranslateX})`,
            transformOrigin: 'top left',
          }}
        >
          {/* Soft physical studio ambient + contact shadow grounding the book on the ivory table */}
          <div
            className="pointer-events-none absolute -bottom-10 left-1/2 h-14 -translate-x-1/2 rounded-full blur-[28px] transition-all duration-700"
            style={{
              width: shadowWidth,
              background:
                'radial-gradient(ellipse at center, rgba(16,22,36,0.28) 0%, rgba(16,22,36,0.1) 52%, transparent 78%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-3.5 left-1/2 h-5 -translate-x-1/2 rounded-full blur-[10px] transition-all duration-700"
            style={{
              width: shadowWidth,
              background: 'rgba(10,14,24,0.28)',
            }}
            aria-hidden="true"
          />

          {spreadIndex > 0 && (
            <div
              className="pointer-events-none absolute inset-y-[3px] -left-[7px] w-[8px] rounded-l-[1px] border-y border-l border-[#9AA6BA]/45 transition-opacity duration-500"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #0b1633 0px, #0b1633 1px, #dfe5ef 1px, #dfe5ef 2px, #c3ccdb 2px, #c3ccdb 3px)',
                opacity: spreadIndex === lastSpread ? 1 : 0.85,
              }}
              aria-hidden="true"
            />
          )}
          {spreadIndex < lastSpread && (
            <div
              className="pointer-events-none absolute inset-y-[3px] -right-[7px] w-[8px] rounded-r-[1px] border-y border-r border-[#9AA6BA]/45 transition-opacity duration-500"
              style={{
                background:
                  'repeating-linear-gradient(90deg, #c3ccdb 0px, #c3ccdb 1px, #dfe5ef 1px, #dfe5ef 2px, #0b1633 2px, #0b1633 3px)',
                opacity: spreadIndex === 0 ? 1 : 0.85,
              }}
              aria-hidden="true"
            />
          )}

        <div
          className={`pointer-events-none absolute inset-y-0 left-1/2 z-50 w-[3px] -translate-x-1/2 transition-opacity duration-500 ${
            (spreadIndex > 0 && spreadIndex < lastSpread) || activeFlip !== null
              ? 'opacity-100'
              : 'opacity-0'
          }`}
          style={{
            background:
              'linear-gradient(180deg, rgba(16,24,42,0.22) 0%, rgba(10,16,30,0.62) 16%, rgba(10,16,30,0.62) 84%, rgba(16,24,42,0.22) 100%)',
            boxShadow: '0 0 18px 3px rgba(8, 14, 28, 0.38)',
          }}
          aria-hidden="true"
        />

        {sheets.map((sheet, idx) => {
          const isFlipped = spreadIndex > idx;
          const isCurrentlyTurning = activeFlip?.sheetId === idx;
          const turningForward =
            isCurrentlyTurning && activeFlip?.direction === 'forward';
          const turningBackward =
            isCurrentlyTurning && activeFlip?.direction === 'backward';
          const isMultiJumpOtherSheet =
            activeFlip !== null &&
            !isCurrentlyTurning &&
            Math.abs(activeFlip.toSpread - activeFlip.fromSpread) > 1;

          const isTopRight = !isFlipped && spreadIndex === idx;
          const isTopLeft = isFlipped && spreadIndex - 1 === idx;

          const restingRotateY = isFlipped
            ? isTopLeft && hoverCorner === 'left'
              ? -175.5
              : -180
            : isTopRight && hoverCorner === 'right'
            ? -4.5
            : 0;

          const restingSkewY = isFlipped
            ? isTopLeft && hoverCorner === 'left'
              ? 0.6
              : 0
            : isTopRight && hoverCorner === 'right'
            ? -0.6
            : 0;

          const restingZ = isFlipped
            ? idx * 0.6
            : (sheets.length - 1 - idx) * 0.6;

          const animateProps = turningForward
            ? {
                rotateY: [0, -88, -180],
                skewY: [0, -1.9, 0],
                scaleX: [1, 0.986, 1],
                z: [restingZ, 22, idx * 0.6],
              }
            : turningBackward
            ? {
                rotateY: [-180, -92, 0],
                skewY: [0, 1.9, 0],
                scaleX: [1, 0.986, 1],
                z: [restingZ, 22, (sheets.length - 1 - idx) * 0.6],
              }
            : {
                rotateY: restingRotateY,
                skewY: restingSkewY,
                scaleX: 1,
                z: restingZ,
              };

          const transitionProps = isCurrentlyTurning
            ? {
                duration: DESKTOP_FLIP_DURATION_MS / 1000,
                times: [0, 0.48, 1],
                ease: PAPER_EASE,
              }
            : isMultiJumpOtherSheet
            ? { duration: 0 }
            : {
                duration: 0.28,
                ease: PAPER_EASE,
              };

          const showRightRevealedShadow = revealedRightSheetId === idx;
          const showRightLandingShadow = landingRightSheetId === idx;
          const showLeftRevealedShadow = revealedLeftSheetId === idx;
          const showLeftLandingShadow = landingLeftSheetId === idx;

          return (
            <motion.div
              key={sheet.id}
              className="magazine-sheet absolute inset-y-0 left-1/2 w-[480px]"
              initial={false}
              animate={animateProps}
              transition={transitionProps}
              style={{
                zIndex: getSheetZIndex(idx),
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
              }}
            >
              {/* FRONT FACE */}
              <div
                className={`magazine-face paper-edge-right absolute inset-0 rounded-r-[3px] border shadow-[18px_22px_52px_-12px_rgba(14,20,36,0.32)] ${
                  idx === 0
                    ? 'border-[#1E2E4E]/75 bg-[#071026]'
                    : 'border-[#081228]/14 bg-[#F5F7FB]'
                }`}
                style={{
                  pointerEvents: isFlipped || isFlipping ? 'none' : 'auto',
                }}
              >
                <div
                  className={`spine-shadow-right pointer-events-none absolute inset-y-0 left-0 z-30 w-10 transition-opacity duration-500 ${
                    idx === 0 && !isFlipped ? 'opacity-28' : 'opacity-100'
                  }`}
                  aria-hidden="true"
                />

                {sheet.front}

                {isCurrentlyTurning && (
                  <motion.div
                    key={`front-sheen-${activeFlip.runId}`}
                    initial={{ opacity: 0, x: turningForward ? '24%' : '-24%' }}
                    animate={{
                      opacity: [0, 0.72, 0.08],
                      x: turningForward ? ['24%', '0%', '-18%'] : ['-22%', '0%', '22%'],
                    }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      times: [0, 0.45, 1],
                      ease: PAPER_EASE,
                    }}
                    className="curvature-sheen-front pointer-events-none absolute inset-0 z-40"
                    aria-hidden="true"
                  />
                )}

                {showRightRevealedShadow && activeFlip && (
                  <motion.div
                    key={`r-reveal-${activeFlip.runId}`}
                    initial={{ opacity: 0.92, x: '0%' }}
                    animate={{ opacity: 0, x: '-22%' }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      ease: PAPER_EASE,
                    }}
                    className="pointer-events-none absolute inset-0 z-40"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(0,2,12,0.88) 0%, rgba(0,2,12,0.5) 36%, rgba(0,2,12,0.14) 70%, transparent 100%)',
                    }}
                    aria-hidden="true"
                  />
                )}

                {showRightLandingShadow && activeFlip && (
                  <motion.div
                    key={`r-land-${activeFlip.runId}`}
                    initial={{ opacity: 0, x: '-16%' }}
                    animate={{ opacity: 0.85, x: '0%' }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      ease: PAPER_EASE,
                    }}
                    className="pointer-events-none absolute inset-0 z-40"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(0,2,12,0.82) 0%, rgba(0,2,12,0.45) 40%, rgba(0,2,12,0.12) 76%, transparent 100%)',
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>

              {/* BACK FACE */}
              <div
                className={`magazine-face magazine-face-back paper-edge-left absolute inset-0 rounded-l-[3px] border shadow-[-18px_22px_52px_-12px_rgba(14,20,36,0.32)] ${
                  idx === sheets.length - 1
                    ? 'border-[#1E2E4E]/75 bg-[#071026]'
                    : 'border-[#081228]/14 bg-[#F5F7FB]'
                }`}
                style={{
                  pointerEvents: !isFlipped || isFlipping ? 'none' : 'auto',
                }}
              >
                <div
                  className={`spine-shadow-left pointer-events-none absolute inset-y-0 right-0 z-30 w-10 transition-opacity duration-500 ${
                    idx === sheets.length - 1 && isFlipped ? 'opacity-28' : 'opacity-100'
                  }`}
                  aria-hidden="true"
                />

                {sheet.back}

                {isCurrentlyTurning && (
                  <motion.div
                    key={`back-sheen-${activeFlip.runId}`}
                    initial={{ opacity: 0.14, x: turningForward ? '-22%' : '22%' }}
                    animate={{
                      opacity: [0.14, 0.72, 0],
                      x: turningForward ? ['-22%', '0%', '22%'] : ['22%', '0%', '-18%'],
                    }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      times: [0, 0.52, 1],
                      ease: PAPER_EASE,
                    }}
                    className="curvature-sheen-back pointer-events-none absolute inset-0 z-40"
                    aria-hidden="true"
                  />
                )}

                {showLeftRevealedShadow && activeFlip && (
                  <motion.div
                    key={`l-reveal-${activeFlip.runId}`}
                    initial={{ opacity: 0.92, x: '0%' }}
                    animate={{ opacity: 0, x: '22%' }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      ease: PAPER_EASE,
                    }}
                    className="pointer-events-none absolute inset-0 z-40"
                    style={{
                      background:
                        'linear-gradient(270deg, rgba(0,2,12,0.88) 0%, rgba(0,2,12,0.5) 36%, rgba(0,2,12,0.14) 70%, transparent 100%)',
                    }}
                    aria-hidden="true"
                  />
                )}

                {showLeftLandingShadow && activeFlip && (
                  <motion.div
                    key={`l-land-${activeFlip.runId}`}
                    initial={{ opacity: 0, x: '16%' }}
                    animate={{ opacity: 0.85, x: '0%' }}
                    transition={{
                      duration: DESKTOP_FLIP_DURATION_MS / 1000,
                      ease: PAPER_EASE,
                    }}
                    className="pointer-events-none absolute inset-0 z-40"
                    style={{
                      background:
                        'linear-gradient(270deg, rgba(0,2,12,0.82) 0%, rgba(0,2,12,0.45) 40%, rgba(0,2,12,0.12) 76%, transparent 100%)',
                    }}
                    aria-hidden="true"
                  />
                )}
              </div>
            </motion.div>
          );
        })}
        </div>
      </div>

      {/* Cover-only Editorial Studio onboarding hint */}
      {showDesktopHint && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.25 }}
          className="pointer-events-none mt-5 flex shrink-0 items-center justify-center gap-2 font-mono text-[10.5px] font-medium tracking-[0.26em] text-[#525866] uppercase"
        >
          <span>Nhấp vào trang để khám phá</span>
          <motion.span
            animate={{ x: [0, 4, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ArrowRight className="h-3.5 w-3.5 opacity-70" />
          </motion.span>
        </motion.div>
      )}
    </div>
  );
}
