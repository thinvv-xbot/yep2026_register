import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type AnimationPlaybackControls,
} from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EVENT_CONFIG } from '../data/eventContent';
import { TOTAL_PAGES } from '../types/magazine';

export const MOBILE_PAGE_W = 480;
export const MOBILE_PAGE_H = 660;
export const MOBILE_FLIP_DURATION_MS = 560;

// Smooth weighted-paper cubic bezier (crisp lift, velvety glide, no bounce)
const PAPER_EASE: [number, number, number, number] = [0.28, 0.08, 0.22, 1];
const SETTLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Thresholds for physical touch-turn commitment
const DRAG_LOCK_PX = 7;
const COMMIT_PROGRESS_THRESHOLD = 0.28;
const FLICK_VELOCITY_THRESHOLD = 0.36; // px/ms
const FLICK_MIN_DISTANCE_PX = 24;
const TAP_MAX_MOVE_PX = 10;

interface MobileFlipSession {
  direction: 'forward' | 'backward';
  /** Page resting flat underneath the turning leaf */
  underPage: number;
  /** Page mounted on the front (reader-facing) side of the turning leaf */
  leafFrontPage: number;
  /** Logical destination page index once the flip completes */
  targetPage: number;
  /** True while running programmatic settle/complete animation */
  animating: boolean;
}

interface MobileMagazineProps {
  pageIndex: number;
  pageNodes: React.ReactNode[];
  safeScale: number;
  stageRef: React.RefObject<HTMLDivElement | null>;
  showOnboardingHint: boolean;
  onCommitPage: (nextPage: number) => void;
  onFirstExplore: () => void;
}

/**
 * Refined matte-satin reverse stock rendered on the physical back face of the
 * turning mobile page. Prevents unreadable mirrored content while preserving
 * authentic physical depth and THE ICONS ISSUE cobalt/navy/silver palette.
 */
function TurningLeafBackFace({ pageNumber }: { pageNumber: number }) {
  const formatted = String(pageNumber + 1).padStart(2, '0');
  const total = String(TOTAL_PAGES).padStart(2, '0');
  const isLightBack = pageNumber > 0 && pageNumber < TOTAL_PAGES - 1;

  return (
    <div
      className={`mobile-leaf-face printed-page absolute inset-0 flex flex-col justify-between rounded-l-[3px] border p-7 ${
        isLightBack
          ? 'mobile-paper-back-light border-[#081228]/14'
          : 'mobile-paper-back border-[#1E2E4E]/70'
      }`}
      style={{
        transform: 'rotateY(180deg) translateZ(0.6px)',
      }}
      aria-hidden="true"
    >
      {/* Left binding shadow edge (becomes right spine side when turned over) */}
      <div
        className="spine-shadow-left pointer-events-none absolute inset-y-0 right-0 z-10 w-10 opacity-75"
        aria-hidden="true"
      />
      {/* Subtle outer paper thickness rim on left edge */}
      <div
        className="paper-edge-left pointer-events-none absolute inset-0 z-10"
        aria-hidden="true"
      />

      {/* Minimalist printed editorial reverse-side header */}
      <div
        className={`flex items-center justify-between border-b pb-2.5 text-[10px] font-mono tracking-[0.22em] uppercase ${
          isLightBack
            ? 'border-[#081228]/14 text-[#4D5D78]/75'
            : 'border-[#BFD4EC]/18 text-[#B4C6DE]/55'
        }`}
      >
        <span>{EVENT_CONFIG.magazineTitle}</span>
        <span className="tabular-nums">
          {formatted} / {total}
        </span>
      </div>

      {/* Subtle embossed monogram watermark */}
      <div className="flex flex-1 flex-col items-center justify-center text-center select-none">
        <span
          className={`font-display text-[92px] font-black italic leading-none tracking-[0.04em] ${
            isLightBack ? 'text-[#081228]/[0.06]' : 'text-[#BFD4EC]/[0.08]'
          }`}
        >
          X
        </span>
        <span
          className={`mt-2 font-mono text-[9.5px] tracking-[0.34em] uppercase ${
            isLightBack ? 'text-[#4D5D78]/55' : 'text-[#B4C6DE]/35'
          }`}
        >
          {EVENT_CONFIG.issueTitle} · {EVENT_CONFIG.edition}
        </span>
      </div>

      {/* Quiet bottom colophon hairline */}
      <div
        className={`flex items-center justify-between border-t pt-2.5 text-[9px] font-mono tracking-[0.2em] uppercase ${
          isLightBack
            ? 'border-[#081228]/12 text-[#4D5D78]/65'
            : 'border-[#BFD4EC]/14 text-[#B4C6DE]/42'
        }`}
      >
        <span>Ấn bản sưu tầm</span>
        <span>{EVENT_CONFIG.eventName}</span>
      </div>
    </div>
  );
}

/**
 * Dedicated mobile & compact-tablet single-page 3D magazine flip experience.
 *
 * Key architecture:
 * - Zero React re-renders during touch drag (60fps GPU-driven MotionValues).
 * - Direct `perspective(1700px)` on the turning sheet itself so iOS Safari and
 *   Android Chrome render true double-sided 3D rotation with zero backface bugs.
 * - Pointer capture prevents dropped edge-drag releases.
 * - Strict interactive-target guards keep Page 05 RSVP form inputs conflict-free.
 */
export function MobileMagazine({
  pageIndex,
  pageNodes,
  safeScale,
  stageRef,
  showOnboardingHint,
  onCommitPage,
  onFirstExplore,
}: MobileMagazineProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const animControlsRef = useRef<AnimationPlaybackControls | null>(null);
  const isAnimatingRef = useRef(false);
  const committedViaGestureRef = useRef(false);
  const prevPageRef = useRef(pageIndex);

  // Pointer gesture tracking (kept in refs to avoid per-frame re-renders)
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startTime: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    mode: 'idle' | 'dragging' | 'blocked';
    direction: 'forward' | 'backward' | null;
  } | null>(null);

  // Active flip session state (changes only on gesture start / end / page change)
  const [session, setSession] = useState<MobileFlipSession | null>(null);
  const sessionRef = useRef<MobileFlipSession | null>(null);
  sessionRef.current = session;

  /**
   * Normalized flip progress for the turning leaf:
   * - `0` = leaf lies flat on the right facing the reader (`rotateY = 0deg`).
   * - `1` = leaf is turned fully over to the left revealing the page underneath (`rotateY = -176deg`).
   */
  const progress = useMotionValue(0);

  // Subtle rubber-band nudge when attempting to swipe past cover / back cover
  const bounceX = useMotionValue(0);

  // Continuous GPU-derived 3D paper transforms
  const leafRotateY = useTransform(progress, [0, 1], [0, -176]);
  // Gentle paper bow/curl peaking mid-turn
  const leafSkewY = useTransform(progress, [0, 0.45, 0.85, 1], [0, -2.5, -1.2, 0]);
  const leafScaleY = useTransform(progress, [0, 0.48, 1], [1, 1.016, 1]);
  const leafZ = useTransform(progress, [0, 0.5, 1], [2, 28, 2]);

  const leafTransform = useMotionTemplate`perspective(1700px) translateZ(${leafZ}px) rotateY(${leafRotateY}deg) skewY(${leafSkewY}deg) scaleY(${leafScaleY})`;

  // Dynamic light sheen sweeping smoothly across the front face as it lifts
  const frontSheenOpacity = useTransform(progress, [0, 0.16, 0.44, 0.65], [0, 0.52, 0.78, 0.1]);
  const frontSheenX = useTransform(progress, [0, 0.6], ['32%', '-30%']);

  // Reflected soft sheen across the physical back face as it swings past 90°
  const backSheenOpacity = useTransform(progress, [0.42, 0.65, 0.92, 1], [0.55, 0.34, 0.12, 0]);

  // Dynamic cast shadow falling onto the stationary page underneath
  const underShadowOpacity = useTransform(progress, [0, 0.14, 0.55, 0.92, 1], [0.68, 0.78, 0.46, 0.08, 0]);
  const underShadowX = useTransform(progress, [0, 1], ['0%', '-48%']);

  // Subtle depth shadow cast onto the turning leaf right near the spine
  const leafEdgeShadowOpacity = useTransform(progress, [0, 0.35, 0.75, 1], [0.22, 0.65, 0.48, 0.15]);

  // Gentle rubber-band spring transform when blocked at boundaries
  const bookBounceTransform = useMotionTemplate`scale(${safeScale}) translateX(${bounceX}px)`;

  const stopActiveAnimation = useCallback(() => {
    if (animControlsRef.current) {
      animControlsRef.current.stop();
      animControlsRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopActiveAnimation();
    };
  }, [stopActiveAnimation]);

  const isInteractiveTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest(
        'input, textarea, select, button, label, a, form, [data-no-swipe]'
      )
    );
  };

  /**
   * Executes a smooth programmatic completion or snap-back animation from the
   * current live `progress` value so there is never an angle jump on release.
   */
  const runTurnAnimation = useCallback(
    (
      active: MobileFlipSession,
      toValue: 0 | 1,
      durationSec: number,
      onDone: () => void
    ) => {
      stopActiveAnimation();
      isAnimatingRef.current = true;
      setSession({ ...active, animating: true });

      animControlsRef.current = animate(progress, toValue, {
        duration: Math.max(0.18, durationSec),
        ease: toValue === 1 ? PAPER_EASE : SETTLE_EASE,
        onComplete: () => {
          animControlsRef.current = null;
          isAnimatingRef.current = false;
          onDone();
        },
      });
    },
    [progress, stopActiveAnimation]
  );

  /**
   * Starts a programmatic flip when triggered externally (e.g., Cover CTA button,
   * Invitation CTA, RSVP "View My Icon Pass", tap zones, or Back Cover actions).
   */
  const startProgrammaticFlip = useCallback(
    (fromPage: number, toPage: number) => {
      if (isAnimatingRef.current || fromPage === toPage) return;
      const direction: 'forward' | 'backward' =
        toPage > fromPage ? 'forward' : 'backward';

      const newSession: MobileFlipSession =
        direction === 'forward'
          ? {
              direction: 'forward',
              underPage: toPage,
              leafFrontPage: fromPage,
              targetPage: toPage,
              animating: true,
            }
          : {
              direction: 'backward',
              underPage: fromPage,
              leafFrontPage: toPage,
              targetPage: toPage,
              animating: true,
            };

      progress.set(direction === 'forward' ? 0 : 1);
      onFirstExplore();

      runTurnAnimation(
        newSession,
        direction === 'forward' ? 1 : 0,
        MOBILE_FLIP_DURATION_MS / 1000,
        () => {
          setSession(null);
          progress.set(0);
          committedViaGestureRef.current = true;
          onCommitPage(toPage);
        }
      );
    },
    [onCommitPage, onFirstExplore, progress, runTurnAnimation]
  );

  // Sync external page jumps triggered by buttons inside pages (e.g., Open The Issue, View Pass)
  useEffect(() => {
    const prev = prevPageRef.current;
    if (prev === pageIndex) return;
    prevPageRef.current = pageIndex;

    if (committedViaGestureRef.current) {
      committedViaGestureRef.current = false;
      return;
    }

    // External button navigation: play the physical 3D leaf turn smoothly
    if (!isAnimatingRef.current && !sessionRef.current) {
      const direction: 'forward' | 'backward' =
        pageIndex > prev ? 'forward' : 'backward';

      const newSession: MobileFlipSession =
        direction === 'forward'
          ? {
              direction: 'forward',
              underPage: pageIndex,
              leafFrontPage: prev,
              targetPage: pageIndex,
              animating: true,
            }
          : {
              direction: 'backward',
              underPage: prev,
              leafFrontPage: pageIndex,
              targetPage: pageIndex,
              animating: true,
            };

      progress.set(direction === 'forward' ? 0 : 1);
      onFirstExplore();

      runTurnAnimation(
        newSession,
        direction === 'forward' ? 1 : 0,
        MOBILE_FLIP_DURATION_MS / 1000,
        () => {
          setSession(null);
          progress.set(0);
        }
      );
    }
  }, [onFirstExplore, pageIndex, progress, runTurnAnimation]);

  const handleBoundaryBounce = useCallback(
    (dir: -1 | 1) => {
      animate(bounceX, [0, dir * 18, 0], {
        duration: 0.34,
        times: [0, 0.36, 1],
        ease: SETTLE_EASE,
      });
    },
    [bounceX]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isAnimatingRef.current || isInteractiveTarget(e.target)) return;
    // Avoid hijacking OS screen-edge swipe-back gestures on iOS/Android
    if (e.clientX < 8 || e.clientX > window.innerWidth - 8) return;

    const now = performance.now();
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: now,
      lastX: e.clientX,
      lastTime: now,
      velocityX: 0,
      mode: 'idle',
      direction: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId || isAnimatingRef.current) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const now = performance.now();
    const dt = Math.max(8, now - g.lastTime);
    const instantVx = (e.clientX - g.lastX) / dt;
    // Smooth EMA velocity for reliable flick detection
    g.velocityX = g.velocityX * 0.55 + instantVx * 0.45;
    g.lastX = e.clientX;
    g.lastTime = now;

    if (g.mode === 'idle') {
      if (Math.abs(dx) < DRAG_LOCK_PX && Math.abs(dy) < DRAG_LOCK_PX) return;

      // Reject predominantly vertical gestures
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        g.mode = 'blocked';
        return;
      }

      const direction: 'forward' | 'backward' = dx < 0 ? 'forward' : 'backward';
      const canTurn =
        direction === 'forward'
          ? pageIndex < TOTAL_PAGES - 1
          : pageIndex > 0;

      if (!canTurn) {
        g.mode = 'blocked';
        handleBoundaryBounce(direction === 'forward' ? -1 : 1);
        return;
      }

      g.mode = 'dragging';
      g.direction = direction;

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }

      const nextPage = direction === 'forward' ? pageIndex + 1 : pageIndex - 1;
      const newSession: MobileFlipSession =
        direction === 'forward'
          ? {
              direction: 'forward',
              underPage: nextPage,
              leafFrontPage: pageIndex,
              targetPage: nextPage,
              animating: false,
            }
          : {
              direction: 'backward',
              underPage: pageIndex,
              leafFrontPage: nextPage,
              targetPage: nextPage,
              animating: false,
            };

      progress.set(direction === 'forward' ? 0 : 1);
      setSession(newSession);
      onFirstExplore();
    }

    if (g.mode !== 'dragging' || !g.direction) return;

    const dragDistance = Math.max(220, MOBILE_PAGE_W * safeScale * 0.88);
    if (g.direction === 'forward') {
      // Swipe right-to-left increases progress 0 -> 1
      const p = Math.max(0, Math.min(1, -dx / dragDistance));
      progress.set(p);
    } else {
      // Swipe left-to-right decreases progress 1 -> 0
      const p = Math.max(0, Math.min(1, 1 - dx / dragDistance));
      progress.set(p);
    }
  };

  const finishGesture = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    const active = sessionRef.current;

    // 1. Handle non-drag quick taps (tap edge or cover to turn)
    if (!cancelled && g.mode === 'idle') {
      const totalDx = Math.abs(e.clientX - g.startX);
      const totalDy = Math.abs(e.clientY - g.startY);
      if (
        totalDx < TAP_MAX_MOVE_PX &&
        totalDy < TAP_MAX_MOVE_PX &&
        !isInteractiveTarget(e.target) &&
        wrapperRef.current
      ) {
        const rect = wrapperRef.current.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          if (pageIndex === 0) {
            startProgrammaticFlip(0, 1);
            return;
          }
          const relX = (e.clientX - rect.left) / rect.width;
          if (relX <= 0.28 && pageIndex > 0) {
            startProgrammaticFlip(pageIndex, pageIndex - 1);
            return;
          }
          if (relX >= 0.72 && pageIndex < TOTAL_PAGES - 1) {
            startProgrammaticFlip(pageIndex, pageIndex + 1);
            return;
          }
        }
      }
      return;
    }

    // 2. Complete or cancel an active live drag flip from the exact current angle
    if (g.mode !== 'dragging' || !active) return;

    const currentP = progress.get();
    const absDx = Math.abs(e.clientX - g.startX);
    const isForward = active.direction === 'forward';
    const isFlickCommit =
      !cancelled &&
      absDx >= FLICK_MIN_DISTANCE_PX &&
      (isForward
        ? g.velocityX <= -FLICK_VELOCITY_THRESHOLD
        : g.velocityX >= FLICK_VELOCITY_THRESHOLD);

    const shouldCommit =
      !cancelled &&
      (isFlickCommit ||
        (isForward
          ? currentP >= COMMIT_PROGRESS_THRESHOLD
          : 1 - currentP >= COMMIT_PROGRESS_THRESHOLD));

    if (shouldCommit) {
      const targetP: 0 | 1 = isForward ? 1 : 0;
      const remaining = Math.abs(targetP - currentP);
      // Proportion duration smoothly to remaining arc (~450–620ms full sweep)
      const velocityBoost = Math.min(0.18, Math.abs(g.velocityX) * 0.14);
      const durationSec = Math.max(
        0.26,
        Math.min(0.62, remaining * 0.58 - velocityBoost * 0.5)
      );

      runTurnAnimation(active, targetP, durationSec, () => {
        committedViaGestureRef.current = true;
        setSession(null);
        progress.set(0);
        onCommitPage(active.targetPage);
      });
    } else {
      // Gently let the page settle back flat without jumping or bouncing
      const returnP: 0 | 1 = isForward ? 0 : 1;
      const remaining = Math.abs(returnP - currentP);
      const durationSec = Math.max(0.22, Math.min(0.42, remaining * 0.44));

      runTurnAnimation(active, returnP, durationSec, () => {
        setSession(null);
        progress.set(0);
      });
    }
  };

  // Visual paper stack thickness reflecting current position in the magazine
  const rightStackCount = Math.max(0, TOTAL_PAGES - 1 - pageIndex);
  const leftStackCount = Math.max(0, pageIndex);

  const displayedBasePage = session ? session.underPage : pageIndex;

  return (
    <div
      ref={stageRef}
      className="flex h-full w-full flex-col items-center justify-center overflow-hidden touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishGesture(e, false)}
      onPointerCancel={(e) => finishGesture(e, true)}
    >
      {/* Exact proportional scaled footprint wrapper */}
      <div
        ref={wrapperRef}
        className="relative shrink-0"
        style={{
          width: `${MOBILE_PAGE_W * safeScale}px`,
          height: `${MOBILE_PAGE_H * safeScale}px`,
        }}
      >
        <motion.div
          className="relative origin-top-left"
          style={{
            width: `${MOBILE_PAGE_W}px`,
            height: `${MOBILE_PAGE_H}px`,
            transform: bookBounceTransform,
          }}
        >
          {/* Soft physical studio ambient & contact shadows on ivory tabletop */}
          <div
            className="pointer-events-none absolute -bottom-7 left-1/2 h-11 w-[92%] -translate-x-1/2 rounded-full blur-[24px]"
            style={{ background: 'rgba(18, 24, 38, 0.24)' }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-3 left-1/2 h-5 w-[86%] -translate-x-1/2 rounded-full blur-[8px]"
            style={{ background: 'rgba(10, 14, 24, 0.26)' }}
            aria-hidden="true"
          />

          {/* Dynamic left spine binding thickness as pages accumulate on the left */}
          {leftStackCount > 0 && (
            <div
              className="pointer-events-none absolute inset-y-[4px] rounded-l-[1.5px] border-y border-l border-[#9AA6BA]/45 transition-all duration-300"
              style={{
                left: `-${Math.min(7, 2 + leftStackCount * 1.1)}px`,
                width: `${Math.min(7, 2 + leftStackCount * 1.1)}px`,
                background:
                  'repeating-linear-gradient(90deg, #0b1633 0px, #0b1633 1px, #dfe5ef 1px, #dfe5ef 2px)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Dynamic right page-block thickness thinning as user flips toward back cover */}
          {rightStackCount > 0 && (
            <div
              className="pointer-events-none absolute inset-y-[4px] rounded-r-[1.5px] border-y border-r border-[#9AA6BA]/45 transition-all duration-300"
              style={{
                right: `-${Math.min(8, 2 + rightStackCount * 1.25)}px`,
                width: `${Math.min(8, 2 + rightStackCount * 1.25)}px`,
                background:
                  'repeating-linear-gradient(90deg, #dfe5ef 0px, #dfe5ef 1px, #c2cbd9 1px, #c2cbd9 2px)',
              }}
              aria-hidden="true"
            />
          )}

          {/* Subtle depth backing card directly underneath for physical separation */}
          {pageIndex < TOTAL_PAGES - 1 && (
            <div
              className="pointer-events-none absolute inset-[1px] translate-x-[2px] translate-y-[2px] rounded-[2px] border border-[#081228]/14 bg-[#E6ECF4]"
              aria-hidden="true"
            />
          )}

          {/* BASE STATIONARY PAGE (resting flat while top leaf peels cleanly away) */}
          <div
            className={`printed-page absolute inset-0 rounded-[2px] border shadow-[0_24px_56px_-14px_rgba(14,20,36,0.38)] ${
              displayedBasePage === 0 || displayedBasePage === TOTAL_PAGES - 1
                ? 'border-[#1E2E4E]/75 bg-[#071026]'
                : 'border-[#081228]/14 bg-[#F5F7FB]'
            }`}
            style={{ zIndex: 10 }}
          >
            {/* Subtle left spine groove */}
            {displayedBasePage > 0 && (
              <div
                className="spine-shadow-right pointer-events-none absolute inset-y-0 left-0 z-30 w-8 opacity-65"
                aria-hidden="true"
              />
            )}

            {pageNodes[displayedBasePage]}

            {/* Dynamic cast shadow thrown by the turning leaf onto the page beneath */}
            {session && (
              <motion.div
                className="pointer-events-none absolute inset-0 z-40"
                style={{
                  opacity: underShadowOpacity,
                  x: underShadowX,
                  background:
                    'linear-gradient(90deg, rgba(1,4,16,0.88) 0%, rgba(1,4,16,0.52) 34%, rgba(1,4,16,0.16) 68%, transparent 100%)',
                }}
                aria-hidden="true"
              />
            )}
          </div>

          {/* ACTIVE 3D DOUBLE-SIDED TURNING LEAF */}
          {session && (
            <motion.div
              className="absolute inset-0"
              style={{
                zIndex: 30,
                transformOrigin: 'left center',
                transformStyle: 'preserve-3d',
                transform: leafTransform,
                pointerEvents: 'none',
              }}
            >
              {/* FRONT FACE (reader-facing page content) */}
              <div
                className={`mobile-leaf-face paper-edge-right printed-page absolute inset-0 rounded-r-[3px] border shadow-[18px_16px_46px_-8px_rgba(4,9,24,0.46)] ${
                  session.leafFrontPage === 0 ||
                  session.leafFrontPage === TOTAL_PAGES - 1
                    ? 'border-[#1E2E4E]/75 bg-[#071026]'
                    : 'border-[#081228]/14 bg-[#F5F7FB]'
                }`}
                style={{ transform: 'translateZ(0.6px)' }}
              >
                {session.leafFrontPage > 0 && (
                  <div
                    className="spine-shadow-right pointer-events-none absolute inset-y-0 left-0 z-30 w-8 opacity-70"
                    aria-hidden="true"
                  />
                )}

                {pageNodes[session.leafFrontPage]}

                {/* Moving glossy paper fold highlight */}
                <motion.div
                  className="mobile-curl-edge-sheen pointer-events-none absolute inset-0 z-40"
                  style={{
                    opacity: frontSheenOpacity,
                    x: frontSheenX,
                  }}
                  aria-hidden="true"
                />

                {/* Soft spine-edge crease occlusion as the leaf bends upward */}
                <motion.div
                  className="pointer-events-none absolute inset-y-0 left-0 z-40 w-16"
                  style={{
                    opacity: leafEdgeShadowOpacity,
                    background:
                      'linear-gradient(90deg, rgba(1,4,18,0.84) 0%, rgba(1,4,18,0.32) 45%, transparent 100%)',
                  }}
                  aria-hidden="true"
                />
              </div>

              {/* PHYSICAL BACK FACE (visible as sheet arcs past 90° toward the left) */}
              <TurningLeafBackFace pageNumber={session.leafFrontPage} />

              {/* Soft light sheen crossing the reverse face mid-turn */}
              <motion.div
                className="mobile-leaf-face pointer-events-none absolute inset-0 z-40 rounded-l-[3px]"
                style={{
                  transform: 'rotateY(180deg) translateZ(1.2px)',
                  opacity: backSheenOpacity,
                  background:
                    'linear-gradient(108deg, rgba(180,224,255,0.22) 0%, rgba(255,255,255,0.1) 28%, transparent 62%)',
                }}
                aria-hidden="true"
              />
            </motion.div>
          )}
        </motion.div>
      </div>

      {/* Whisper-quiet cover onboarding hint OR unobtrusive hairline folio indicator */}
      {showOnboardingHint ? (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="pointer-events-none mt-4 flex shrink-0 items-center justify-center gap-2 font-mono text-[10px] font-medium tracking-[0.24em] text-[#525866] uppercase"
        >
          <motion.span
            animate={{ x: [0, -3, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ChevronLeft className="h-3.5 w-3.5 opacity-65" />
          </motion.span>
          <span>Vuốt để khám phá</span>
          <motion.span
            animate={{ x: [0, 3, 0] }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex"
          >
            <ChevronRight className="h-3.5 w-3.5 opacity-65" />
          </motion.span>
        </motion.div>
      ) : (
        <div
          className="mt-3.5 flex shrink-0 items-center gap-3 text-[#5C6372]"
          aria-label={`Trang ${pageIndex + 1} / ${TOTAL_PAGES}`}
        >
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {Array.from({ length: TOTAL_PAGES }).map((_, i) => (
              <span
                key={i}
                className={`block h-[3px] rounded-full transition-all duration-300 ${
                  i === pageIndex
                    ? 'w-4 bg-[#126BFF]/75'
                    : 'w-[5px] bg-[#5C6372]/28'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[9.5px] font-medium tracking-[0.18em] tabular-nums">
            {String(pageIndex + 1).padStart(2, '0')} / {String(TOTAL_PAGES).padStart(2, '0')}
          </span>
        </div>
      )}
    </div>
  );
}
