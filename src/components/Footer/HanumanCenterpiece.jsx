import React, { useEffect, useRef } from 'react';
import { RAMA_CIRCLES } from './ramaChantData';

const CX = 500;
// Center of full circular Rama rings (centered with Lord Hanuman's upper body)
const CY_CENTER = 310;
const SVG_VIEWBOX_MIN_Y = -25;
const SVG_VIEWBOX_WIDTH = 1000;
const SVG_VIEWBOX_HEIGHT = 570;
const MAX_ACTIVE_Y = 536;
const RING_MARGIN = 24;

// Precompute GPU-composited square ring geometry so each circle spins strictly around (500, 310)
const RING_LAYERS = RAMA_CIRCLES.map((circle) => {
  const halfSize = circle.r + RING_MARGIN;
  const size = halfSize * 2;
  const leftPct = ((CX - halfSize) / SVG_VIEWBOX_WIDTH) * 100;
  const topPct = ((CY_CENTER - halfSize - SVG_VIEWBOX_MIN_Y) / SVG_VIEWBOX_HEIGHT) * 100;
  const widthPct = (size / SVG_VIEWBOX_WIDTH) * 100;
  const heightPct = (size / SVG_VIEWBOX_HEIGHT) * 100;
  const isClockwise = circle.id % 2 === 1;
  const dur = 16 + circle.id * 3;

  return {
    ...circle,
    size,
    viewBox: `${CX - halfSize} ${CY_CENTER - halfSize} ${size} ${size}`,
    style: {
      left: `${leftPct}%`,
      top: `${topPct}%`,
      width: `${widthPct}%`,
      height: `${heightPct}%`,
      animation: `${isClockwise ? 'ramaSpinRight' : 'ramaSpinLeft'} ${dur}s linear infinite`,
      willChange: 'transform',
    },
  };
});

/**
 * HanumanCenterpiece
 *
 * Sacred Centerpiece:
 * 1. Lord Hanuman seated in dhyana mudra upon the carved flat rock summit in #742C25.
 * 2. 9 concentric 360° rings of "ರಾಮ" (Rama) in Kannada script spinning on GPU compositor
 *    layers in alternating directions (Right / Left) with zero SVG text-layout lag.
 * 3. Instant, zero-re-render organic Ink Reveal on Hover & Mobile Touch:
 *    Updates SVG mask attributes directly via refs (only while active/animating).
 */
export default function HanumanCenterpiece() {
  const containerRef = useRef(null);
  const maskGroupRef = useRef(null);
  const mainCircleRef = useRef(null);
  const sat1Ref = useRef(null);
  const sat2Ref = useRef(null);
  const sat3Ref = useRef(null);
  const sat4Ref = useRef(null);

  const animStateRef = useRef({
    curX: 500,
    curY: 180,
    curR: 0,
    curOp: 0,
    targetX: 500,
    targetY: 180,
    active: false,
    isTouch: false,
    isTouching: false,
    rafId: 0,
    touchTimerId: 0,
  });

  // Apply ink droplet geometry directly to SVG mask DOM nodes (0 React re-renders)
  const applyMaskDom = (x, y, r, op) => {
    const group = maskGroupRef.current;
    if (!group) return;

    if (r <= 0.5 || op <= 0.01) {
      group.setAttribute('opacity', '0');
      mainCircleRef.current?.setAttribute('r', '0');
      return;
    }

    group.setAttribute('opacity', op.toFixed(3));

    if (mainCircleRef.current) {
      mainCircleRef.current.setAttribute('cx', x.toFixed(1));
      mainCircleRef.current.setAttribute('cy', y.toFixed(1));
      mainCircleRef.current.setAttribute('r', r.toFixed(1));
    }
    if (sat1Ref.current) {
      sat1Ref.current.setAttribute('cx', (x - r * 0.44).toFixed(1));
      sat1Ref.current.setAttribute('cy', (y + r * 0.4).toFixed(1));
      sat1Ref.current.setAttribute('r', (r * 0.38).toFixed(1));
    }
    if (sat2Ref.current) {
      sat2Ref.current.setAttribute('cx', (x + r * 0.48).toFixed(1));
      sat2Ref.current.setAttribute('cy', (y - r * 0.36).toFixed(1));
      sat2Ref.current.setAttribute('r', (r * 0.32).toFixed(1));
    }
    if (sat3Ref.current) {
      sat3Ref.current.setAttribute('cx', (x - r * 0.36).toFixed(1));
      sat3Ref.current.setAttribute('cy', (y - r * 0.44).toFixed(1));
      sat3Ref.current.setAttribute('r', (r * 0.28).toFixed(1));
    }
    if (sat4Ref.current) {
      sat4Ref.current.setAttribute('cx', (x + r * 0.42).toFixed(1));
      sat4Ref.current.setAttribute('cy', (y + r * 0.44).toFixed(1));
      sat4Ref.current.setAttribute('r', (r * 0.3).toFixed(1));
    }
  };

  const startAnimLoop = () => {
    const st = animStateRef.current;
    if (st.rafId) return;

    const tick = () => {
      const targetR = st.active ? (st.isTouch ? 98 : 88) : 0;
      const targetOp = st.active ? 1 : 0;

      // Fast, snappy easing so reveal responds immediately on both desktop hover & mobile touch
      const posEase = st.isTouch ? 0.45 : 0.32;
      const radiusEase = st.active ? 0.36 : 0.22;

      st.curX += (st.targetX - st.curX) * posEase;
      st.curY += (st.targetY - st.curY) * posEase;
      st.curR += (targetR - st.curR) * radiusEase;
      st.curOp += (targetOp - st.curOp) * radiusEase;

      applyMaskDom(st.curX, st.curY, st.curR, st.curOp);

      const settled =
        !st.active && st.curR < 0.5 && st.curOp < 0.01;
      const reachedActive =
        st.active &&
        Math.abs(targetR - st.curR) < 0.3 &&
        Math.abs(targetOp - st.curOp) < 0.01 &&
        Math.abs(st.targetX - st.curX) < 0.3 &&
        Math.abs(st.targetY - st.curY) < 0.3;

      if (settled) {
        st.curR = 0;
        st.curOp = 0;
        applyMaskDom(st.curX, st.curY, 0, 0);
        st.rafId = 0;
        return;
      }

      if (reachedActive) {
        st.curX = st.targetX;
        st.curY = st.targetY;
        st.curR = targetR;
        st.curOp = targetOp;
        applyMaskDom(st.curX, st.curY, st.curR, st.curOp);
        st.rafId = 0;
        return;
      }

      st.rafId = requestAnimationFrame(tick);
    };

    st.rafId = requestAnimationFrame(tick);
  };

  useEffect(() => {
    const st = animStateRef.current;
    return () => {
      if (st.rafId) cancelAnimationFrame(st.rafId);
      if (st.touchTimerId) clearTimeout(st.touchTimerId);
    };
  }, []);

  const updatePointerTarget = (clientX, clientY, isTouch = false, snapOnWake = false) => {
    const el = containerRef.current;
    if (!el || clientX === undefined || clientY === undefined) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const x = Math.max(0, Math.min(1000, ((clientX - rect.left) / rect.width) * 1000));
    const y = SVG_VIEWBOX_MIN_Y + ((clientY - rect.top) / rect.height) * SVG_VIEWBOX_HEIGHT;

    const st = animStateRef.current;

    // Do NOT trigger or continue reveal below rock boundaries (Y > 536)
    if (y > MAX_ACTIVE_Y) {
      if (st.active) {
        st.active = false;
        startAnimLoop();
      }
      return;
    }

    const clampedY = Math.max(SVG_VIEWBOX_MIN_Y, Math.min(MAX_ACTIVE_Y, y));
    const wakingFromHidden = !st.active || st.curR < 4 || snapOnWake;

    st.targetX = x;
    st.targetY = clampedY;
    st.active = true;
    st.isTouch = isTouch;

    // Snap immediately to cursor/finger when opening so it doesn't drag slowly from old coords
    if (wakingFromHidden) {
      st.curX = x;
      st.curY = clampedY;
      if (isTouch && st.curR < 32) {
        st.curR = 32;
        st.curOp = 0.7;
        applyMaskDom(st.curX, st.curY, st.curR, st.curOp);
      }
    }

    startAnimLoop();
  };

  const handlePointerDown = (e) => {
    const isTouch = e.pointerType !== 'mouse';
    const st = animStateRef.current;
    st.isTouching = true;
    if (st.touchTimerId) {
      clearTimeout(st.touchTimerId);
      st.touchTimerId = 0;
    }
    updatePointerTarget(e.clientX, e.clientY, isTouch, true);
  };

  const handlePointerMove = (e) => {
    const isTouch = e.pointerType !== 'mouse';
    const st = animStateRef.current;
    if (isTouch && !st.isTouching) return;
    updatePointerTarget(e.clientX, e.clientY, isTouch, false);
  };

  const handlePointerUp = (e) => {
    const st = animStateRef.current;
    st.isTouching = false;
    if (e.pointerType !== 'mouse') {
      // Hold brief mobile reveal after tap so devotee sees Sri Rama & Sita, then cover smoothly
      if (st.touchTimerId) clearTimeout(st.touchTimerId);
      st.touchTimerId = setTimeout(() => {
        st.active = false;
        startAnimLoop();
      }, 950);
    }
  };

  const handlePointerLeave = () => {
    const st = animStateRef.current;
    st.isTouching = false;
    if (st.touchTimerId) {
      clearTimeout(st.touchTimerId);
      st.touchTimerId = 0;
    }
    st.active = false;
    startAnimLoop();
  };

  return (
    <div
      ref={containerRef}
      className="w-full max-w-[340px] xs:max-w-[400px] sm:max-w-[600px] md:max-w-[760px] lg:max-w-[920px] xl:max-w-[1000px] mx-auto aspect-[1000/570] relative select-none group touch-pan-y cursor-pointer overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerLeave}
      onPointerLeave={handlePointerLeave}
      aria-label="Lord Hanuman seated upon the sacred rock surrounded by rotating Rama rings in Kannada with interactive ink reveal of Sri Rama and Sita"
    >
      {/* Pure CSS Keyframes for zero-lag GPU compositor ring rotations */}
      <style>{`
        @keyframes ramaSpinRight {
          from { transform: rotate3d(0, 0, 1, 0deg); }
          to { transform: rotate3d(0, 0, 1, 360deg); }
        }
        @keyframes ramaSpinLeft {
          from { transform: rotate3d(0, 0, 1, 0deg); }
          to { transform: rotate3d(0, 0, 1, -360deg); }
        }
      `}</style>

      {/* =================================================================== */}
      {/* LAYER 1: SRI RAMA & MATA SITA BEHIND THE TEXT (INK REVEAL ON HOVER) */}
      {/* Clipped strictly above rock bottom (Y <= 536)                       */}
      {/* =================================================================== */}
      <svg
        viewBox="0 -25 1000 570"
        className="absolute inset-0 w-full h-full block pointer-events-none z-10"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="aboveRockBottomClip">
            <rect x="-500" y="-200" width="2000" height="736" />
          </clipPath>

          {/* Fast Ink Bleed Filter (2 octaves, userSpaceOnUse bounds for crisp 60fps mobile perf) */}
          <filter
            id="inkBleedHover"
            filterUnits="userSpaceOnUse"
            x="0"
            y="-25"
            width="1000"
            height="570"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.042"
              numOctaves="2"
              result="noise"
              seed="42"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="22"
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
            <feGaussianBlur in="displaced" stdDeviation="1.2" />
          </filter>

          {/* Dynamic Interactive Ink Mask updated via direct DOM refs */}
          <mask id="ramsitaInkMask" maskUnits="userSpaceOnUse" x="0" y="-25" width="1000" height="570">
            <rect x="-100" y="-100" width="1200" height="750" fill="#000000" />
            <g ref={maskGroupRef} filter="url(#inkBleedHover)" opacity="0">
              <circle ref={mainCircleRef} cx="500" cy="180" r="0" fill="#ffffff" />
              <circle ref={sat1Ref} cx="500" cy="180" r="0" fill="#ffffff" />
              <circle ref={sat2Ref} cx="500" cy="180" r="0" fill="#ffffff" />
              <circle ref={sat3Ref} cx="500" cy="180" r="0" fill="#ffffff" />
              <circle ref={sat4Ref} cx="500" cy="180" r="0" fill="#ffffff" />
            </g>
            <rect x="-500" y="538" width="2000" height="500" fill="#000000" />
          </mask>
        </defs>

        <g id="ramsita-reveal-layer" clipPath="url(#aboveRockBottomClip)">
          <image
            href="/ramsita.webp"
            x={CX - 215}
            y={28}
            width={430}
            height={490}
            preserveAspectRatio="xMidYMid meet"
            mask="url(#ramsitaInkMask)"
            className="select-none pointer-events-none"
          />
        </g>
      </svg>

      {/* =================================================================== */}
      {/* LAYER 2: 9 GPU-COMPOSITED CONCENTRIC "ರಾಮ" CIRCLES                 */}
      {/* Each ring sits in its own GPU layer spinning smoothly with CSS      */}
      {/* Strictly clipped at bottom Y <= 536 (1.58% from bottom)             */}
      {/* =================================================================== */}
      <div
        id="rama-circles-layer"
        className="absolute inset-0 pointer-events-none z-20"
        style={{ clipPath: 'inset(0px 0px 1.58% 0px)' }}
        aria-hidden="true"
      >
        {RING_LAYERS.map((ring) => (
          <div
            key={`circle-layer-${ring.id}`}
            className="absolute origin-center pointer-events-none"
            style={ring.style}
          >
            <svg viewBox={ring.viewBox} className="w-full h-full block overflow-visible">
              <path
                id={`rama-circle-${ring.id}`}
                d={`M ${CX} ${CY_CENTER - ring.r} A ${ring.r} ${ring.r} 0 1 1 ${CX} ${CY_CENTER + ring.r} A ${ring.r} ${ring.r} 0 1 1 ${CX} ${CY_CENTER - ring.r} Z`}
                fill="none"
              />
              <text
                className="fill-[#742C25] font-serif font-bold select-none tracking-normal"
                style={{
                  fontSize: `${ring.fontSize}px`,
                  fontFamily: "'Noto Serif Kannada', 'Tiro Kannada', 'Georgia', serif",
                  wordSpacing: '0.42em',
                  letterSpacing: '0.02em',
                }}
              >
                <textPath
                  href={`#rama-circle-${ring.id}`}
                  startOffset="0%"
                  textLength={ring.circumference}
                  lengthAdjust="spacing"
                >
                  {ring.text}
                </textPath>
              </text>
            </svg>
          </div>
        ))}
      </div>

      {/* =================================================================== */}
      {/* LAYER 3: INTEGRATED ROCK SUMMIT & LORD HANUMAN (FOREGROUND)         */}
      {/* =================================================================== */}
      <svg
        viewBox="0 -25 1000 570"
        className="absolute inset-0 w-full h-full block pointer-events-none z-30"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <g id="footer-rock-summit">
          <path
            d="M 270 545 L 305 517 C 335 501, 365 485, 400 485 L 600 485 C 635 485, 665 501, 695 517 L 730 545 Z"
            fill="#742C25"
          />
          <path
            d="M 390 486 L 610 486"
            stroke="#C79A45"
            strokeWidth="1"
            strokeOpacity="0.35"
          />
        </g>

        <image
          href="/hanuman.webp"
          x={CX - 130}
          y={233}
          width={260}
          height={260}
          preserveAspectRatio="xMidYMid meet"
          className="drop-shadow-lg"
        />
      </svg>
    </div>
  );
}
