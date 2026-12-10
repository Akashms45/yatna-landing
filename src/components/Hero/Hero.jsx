import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu, X } from 'lucide-react';
import { LOGO_PATH } from '../../assets/logoData';
import {
  HERO_ARCH_SHAPE_PATH,
  HERO_OUTER_VINE_PATH,
  LOTUS_MOTIF_PATHS,
  HERO_LOTUS_MOTIFS,
} from './heroArchDecor';

// Register GSAP plugins safely
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

// Three clean languages for instant single-click cycling (no dropdown, no border, no bg)
const LANGUAGES = ['ಕನ್ನಡ', 'English', 'हिन्दी'];

// Karya Siddhi Hanuman Shloka displayed on the left center of the Hero stage
const HERO_SHLOKA = [
  // 0: Kannada
  'ತ್ವಮಸ್ಮಿನ್ ಕಾರ್ಯನಿರ್ಯೋಗೇ\nಪ್ರಮಾಣಂ ಹರಿಸತ್ತಮ\nಹನುಮಾನ್! ಯತ್ನಮಾಸ್ಥಾಯ\nದುಃಖಕ್ಷಯ ಕರೋ ಭವ',
  // 1: English
  'tvamasmin kāryaniryōgē\npramāṇaṁ harisattama\nhanumān! yatnamāsthāya\nduḥkhakṣaya karō bhava',
  // 2: Hindi
  'त्वमस्मिन् कार्यनिर्योगे\nप्रमाणं हरिसत्तम\nहनुमान्! यत्नमास्थाय\nदुःखक्षय करो भव',
];

// WebGL2 Shaders for authentic noise-dissolve ink reveal
const VERTEX_SRC = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = (a_position + 1.0) * 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAGMENT_SRC = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 fragColor;

uniform vec2 u_resolution;
uniform vec3 u_color;
uniform float u_progress;
uniform float u_scale;
uniform float u_soft;
uniform float u_bias;
uniform float u_seed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + u_seed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 5; i++) {
    sum += amp * noise(p);
    norm += amp;
    p *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

void main() {
  float m = min(u_resolution.x, u_resolution.y);
  vec2 p = (v_uv * u_resolution) / m;
  float n = fbm(p * u_scale);
  n = smoothstep(0.28, 0.72, n);
  vec2 d2 = (v_uv - 0.5) * vec2(max(u_resolution.x / max(u_resolution.y, 1.0), 1.0),
                                max(u_resolution.y / max(u_resolution.x, 1.0), 1.0));
  float d = clamp(length(d2) * 1.41421, 0.0, 1.0);
  float t = mix(-u_soft - 0.02, 1.0 + u_soft + 0.02, u_progress);
  float thr = t * (1.0 + u_bias) - u_bias * d;
  float alpha = smoothstep(thr - u_soft, thr + u_soft, n);
  float a = clamp(alpha, 0.0, 1.0);
  fragColor = vec4(u_color * a, a);
}`;

export default function Hero({ langIndex = 0, setLangIndex }) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const glProgressRef = useRef(0);
  const drawWebGLRef = useRef(null);

  // Logo element refs
  const logoWrapperRef = useRef(null);
  const logoGroupRef = useRef(null);
  const emblemPathRef = useRef(null);
  const heroHanumanRef = useRef(null);
  const heroShlokaRef = useRef(null);
  const heroCamelRef = useRef(null);

  // Navbar element refs
  const appNameRef = useRef(null);
  const leftNavRef = useRef(null);
  const rightNavRef = useRef(null);
  const langTextRef = useRef(null);

  // State: active nav item and internal fallback language index
  const [activeNav, setActiveNav] = useState('Home');
  const [internalLang, setInternalLang] = useState(langIndex);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Current active language (prefer parent prop if provided)
  const currentLang = setLangIndex !== undefined ? langIndex : internalLang;

  // Single click cycles cleanly through the 3 languages
  const cycleLanguage = () => {
    const next = (currentLang + 1) % LANGUAGES.length;
    if (setLangIndex) {
      setLangIndex(next);
    } else {
      setInternalLang(next);
    }
  };

  // Scroll back to top
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
  };

  // Scroll directly to the About section
  const scrollToAbout = () => {
    setActiveNav('About');
    const aboutEl = document.getElementById('about');
    if (aboutEl) {
      aboutEl.scrollIntoView({ behavior: 'smooth' });
    }
    if (typeof window !== 'undefined' && window.location.pathname !== '/about') {
      window.history.pushState(null, '', '/about');
    }
  };

  // Scroll directly to the Poojas section
  // const scrollToPoojas = () => {
  //   setActiveNav('Poojas');
  //   const poojasEl = document.getElementById('poojas');
  //   if (poojasEl) {
  //     poojasEl.scrollIntoView({ behavior: 'smooth' });
  //   }
  //   if (typeof window !== 'undefined' && window.location.pathname !== '/poojas') {
  //     window.history.pushState(null, '', '/poojas');
  //   }
  // };

  // Scroll to Poorna Phala
  const scrollToPoornaphala = () => {
    setActiveNav('Poornaphala');
    const poornaphalaEl = document.getElementById('poornaphala');
    if (poornaphalaEl) {
      poornaphalaEl.scrollIntoView({ behavior: 'smooth' });
    }
    if (typeof window !== 'undefined' && window.location.pathname !== '/poornaphala') {
      window.history.pushState(null, '', '/poornaphala');
    }
  };

  // 1. WebGL2 Noise Dissolve Reveal Setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!gl) return;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const posAttr = gl.getAttribLocation(prog, 'a_position');
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const u = (n) => gl.getUniformLocation(prog, n);
    const loc = {
      res: u('u_resolution'),
      color: u('u_color'),
      progress: u('u_progress'),
      scale: u('u_scale'),
      soft: u('u_soft'),
      bias: u('u_bias'),
      seed: u('u_seed'),
    };

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const clientW = canvas.clientWidth || canvas.parentElement?.clientWidth || window.innerWidth;
      const clientH = canvas.clientHeight || canvas.parentElement?.clientHeight || window.innerHeight;
      const w = Math.max(1, Math.round(clientW * dpr));
      const h = Math.max(1, Math.round(clientH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    // Warm cream #F7F0E3 normalized to 0..1
    const r = 0xf7 / 255;
    const g = 0xf0 / 255;
    const b = 0xe3 / 255;
    const seed = 42.0;

    const isMounted = { current: true };

    const drawFrame = () => {
      if (!isMounted.current) return;

      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(posAttr);
      gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform3f(loc.color, r, g, b);
      gl.uniform1f(loc.progress, glProgressRef.current);
      gl.uniform1f(loc.scale, 5.5);
      gl.uniform1f(loc.soft, 0.035);
      gl.uniform1f(loc.bias, 0.22);
      gl.uniform1f(loc.seed, seed);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    drawWebGLRef.current = drawFrame;

    const handleResize = () => {
      resize();
      drawFrame();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(canvas);
    resize();
    drawFrame();

    return () => {
      isMounted.current = false;
      drawWebGLRef.current = null;
      ro.disconnect();
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  // 2. GSAP Scroll Animation
  useEffect(() => {
    if (!containerRef.current || !stageRef.current) return;

    const ctx = gsap.context(() => {
      // Calculate responsive vertical travel distance from center (H/2) to top navbar center
      const computeDistance = () => {
        const h = window.innerHeight;
        const navCenter = window.innerWidth < 640 ? 32 : 40;
        return -(h / 2 - navCenter);
      };

      const computeScale = () => {
        if (window.innerWidth < 480) return 0.24;
        if (window.innerWidth < 640) return 0.28;
        if (window.innerWidth < 1024) return 0.34;
        return 0.38;
      };

      let travelY = computeDistance();

      // Master Scroll-Driven Timeline
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 1.1,
          invalidateOnRefresh: true,
          onRefresh: () => {
            travelY = computeDistance();
          },
        },
      });

      // -----------------------------------------------------------------
      // PHASE 1: Logo moves to top & rotates full one round (360deg)
      // Progress 0.0 -> 0.40
      // -----------------------------------------------------------------

      // 1. Logo travels from screen center up to the top center navbar
      tl.to(
        logoWrapperRef.current,
        {
          y: () => travelY,
          scale: () => computeScale(),
          duration: 0.4,
          ease: 'power2.inOut',
        },
        0.0
      );

      // 2. Logo rotates full one round (360 degrees) ending up in same straight orientation
      tl.to(
        logoGroupRef.current,
        {
          rotation: 360,
          duration: 0.4,
          ease: 'power2.inOut',
        },
        0.0
      );

      // -----------------------------------------------------------------
      // PHASE 2: ONCE placed at top, hero reveal begins
      // Progress 0.40 -> 0.85
      // -----------------------------------------------------------------

      // 3. WebGL FBM Ink Dissolve sweeps smoothly from 0 to 1 on scroll down, and reverses on scroll back
      const inkProgress = { val: 0 };
      tl.to(
        inkProgress,
        {
          val: 1,
          duration: 0.45,
          ease: 'power1.inOut',
          onUpdate: () => {
            glProgressRef.current = inkProgress.val;
            drawWebGLRef.current?.();
          },
        },
        0.40
      );

      // 3b. Centered Hanuman arch subtly settles upward from bottom as the ink dissolve reveals it
      if (heroHanumanRef.current) {
        tl.fromTo(
          heroHanumanRef.current,
          { scale: 0.94, y: 18 },
          {
            scale: 1,
            y: 0,
            duration: 0.45,
            ease: 'power2.out',
          },
          0.40
        );
      }

      // 3c. Sacred Karya Siddhi Shloka fades in smoothly on the left center
      if (heroShlokaRef.current) {
        tl.fromTo(
          heroShlokaRef.current,
          { opacity: 0, x: -24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.35,
            ease: 'power2.out',
          },
          0.48
        );
      }

      // 3d. Camel silhouette settles in on the right center bottom alongside the reveal
      if (heroCamelRef.current) {
        tl.fromTo(
          heroCamelRef.current,
          { opacity: 0, x: 24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.4,
            ease: 'power2.out',
          },
          0.46
        );
      }

      // 4. Logo shifts color from Brick Red (#9E3D2F) to Muted Gold (#C79A45)
      tl.to(
        emblemPathRef.current,
        {
          fill: '#C79A45',
          duration: 0.3,
          ease: 'power1.inOut',
        },
        0.45
      );

      // 4. Left Navbar Items (Home, About) slide out from docked logo toward the left
      tl.fromTo(
        leftNavRef.current,
        {
          opacity: 0,
          x: 40,
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.35,
          ease: 'power3.out',
        },
        0.48
      );

      // 5. Right Navbar Items (Poojas, Poornaphala) slide out from docked logo toward the right
      tl.fromTo(
        rightNavRef.current,
        {
          opacity: 0,
          x: -40,
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.35,
          ease: 'power3.out',
        },
        0.48
      );

      // 6. Top-left App Name ("ಯತ್ನ" in Kannada) fades in
      tl.fromTo(
        appNameRef.current,
        {
          opacity: 0,
          x: -20,
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.3,
          ease: 'power2.out',
        },
        0.52
      );

      // 7. Top-right Language text fades in
      tl.fromTo(
        langTextRef.current,
        {
          opacity: 0,
          x: 20,
        },
        {
          opacity: 1,
          x: 0,
          duration: 0.3,
          ease: 'power2.out',
        },
        0.52
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative w-full h-[270vh] bg-[#742C25]"
    >
      {/* Pinned Viewport Stage */}
      <div
        ref={stageRef}
        className="sticky top-0 w-full h-screen overflow-hidden select-none"
      >
        {/* ============================================================ */}
        {/* LAYER 1: Deep Brick Red (#742C25) + Bottom Cusp-Ogee Arch    */}
        {/* Pure cream (#F7F0E3) shape + Golden Lotus Vine Outer Border  */}
        {/* ============================================================ */}
        <div className="absolute inset-0 bg-[#742C25] z-0 pointer-events-none flex items-end justify-center px-2 sm:px-4">
          <div
            ref={heroHanumanRef}
            className="flex items-end justify-center origin-bottom will-change-transform"
          >
            <svg
              viewBox="-56 -64 768 944"
              className="h-[46vh] xs:h-[50vh] sm:h-[54vh] md:h-[58vh] lg:h-[62vh] w-auto max-w-[94vw] block drop-shadow-[0_-10px_45px_rgba(0,0,0,0.32)]"
              preserveAspectRatio="xMidYMax meet"
              aria-label="Sri Karya Siddhi Anjaneya Swamy within sacred cusp temple arch framed by golden lotus vine"
            >
              <defs>
                <clipPath id="heroMandapaClip">
                  <path d={HERO_ARCH_SHAPE_PATH} />
                </clipPath>
              </defs>

              {/* Flowing Golden Lotus Vine Design wrapping outside the arch border */}
              <g id="hero-outer-lotus-vine" className="pointer-events-none">
                <path
                  d={HERO_OUTER_VINE_PATH}
                  fill="none"
                  stroke="#C79A45"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {HERO_LOTUS_MOTIFS.map((m) => (
                  <g
                    key={m.key}
                    transform={`translate(${m.x}, ${m.y}) rotate(${m.angle}) scale(${m.scale})`}
                    fill="#C79A45"
                  >
                    <path
                      d={LOTUS_MOTIF_PATHS.stem}
                      fill="none"
                      stroke="#C79A45"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <path d={LOTUS_MOTIF_PATHS.bud} />
                    <path d={LOTUS_MOTIF_PATHS.leftLeaf} />
                    <path d={LOTUS_MOTIF_PATHS.rightLeaf} />
                  </g>
                ))}
              </g>

              {/* Pure solid cream (#F7F0E3) cusp-ogee arch silhouette */}
              <path d={HERO_ARCH_SHAPE_PATH} fill="#F7F0E3" />

              {/* Sacred Anjaneya idol clipped cleanly inside the arch touching its edges */}
              <image
                href="/karya.png"
                x="36"
                y="88"
                width="594"
                height="792"
                preserveAspectRatio="xMidYMax meet"
                clipPath="url(#heroMandapaClip)"
              />
            </svg>
          </div>
        </div>

        {/* ============================================================ */}
        {/* RIGHT SIDE CENTER BOTTOM: Sacred Camel Silhouette (/camel.png) */}
        {/* Faces left toward Sri Karya Siddhi Anjaneya Swamy at bottom  */}
        {/* ============================================================ */}
        <div
          ref={heroCamelRef}
          className="absolute z-[5] pointer-events-none select-none opacity-0 bottom-0 right-1.5 sm:right-3 md:right-0 md:left-[calc(50%+23vh)] lg:left-[calc(50%+25vh)] flex items-end justify-center px-1 sm:px-3"
        >
          <img
            src="/camel.png"
            alt="Camel Silhouette"
            className="w-[82px] xs:w-[98px] sm:w-[132px] md:w-[170px] lg:w-[220px] xl:w-[260px] h-auto object-contain object-bottom select-none pointer-events-none"
            decoding="async"
          />
        </div>

        {/* ============================================================ */}
        {/* LEFT CENTER SACRED SHLOKA (Multilingual: KN / EN / HI)       */}
        {/* Left-center on md+, gracefully centered above arch on mobile */}
        {/* ============================================================ */}
        <div
          ref={heroShlokaRef}
          className="absolute z-20 pointer-events-none select-none opacity-0 left-0 right-0 top-20 px-4 text-center md:text-left md:right-auto md:top-1/2 md:-translate-y-1/2 md:left-6 lg:left-12 xl:left-20 md:max-w-[270px] lg:max-w-[360px] xl:max-w-[440px]"
        >
          <div className="inline-block md:border-l-2 md:border-[#C79A45]/80 md:pl-4 lg:pl-5">
            <p
              className="font-serif font-semibold text-[#FFF9EE] text-sm xs:text-base sm:text-lg md:text-lg lg:text-xl xl:text-[26px] leading-relaxed tracking-wide whitespace-pre-line drop-shadow-sm"
              style={{
                fontFamily:
                  currentLang === 0
                    ? "'Noto Serif Kannada', 'Tiro Kannada', 'Malige', serif"
                    : "'Cinzel', 'Malige', serif",
              }}
            >
              {HERO_SHLOKA[currentLang] || HERO_SHLOKA[0]}
            </p>
          </div>
        </div>

        {/* ============================================================ */}
        {/* LAYER 2: WebGL Noise Dissolve Veil in Warm Cream (#F7F0E3)   */}
        {/* Starts 100% solid, dissolves via WebGL FBM noise threshold   */}
        {/* ============================================================ */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-10 block"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            maxWidth: 'none',
            display: 'block',
          }}
        />

        {/* ============================================================ */}
        {/* TOP NAVBAR CONTAINER (Fixed Header Structure)                */}
        {/* ============================================================ */}
        <header className="relative w-full z-40 h-16 sm:h-20 px-3 sm:px-8 lg:px-14 flex items-center justify-between pointer-events-none">
          {/* Left Corner: App Name "ಯತ್ನ" / "Yatna" / "यत्न" based on active language */}
          <div
            ref={appNameRef}
            onClick={scrollToTop}
            className="flex items-center opacity-0 pointer-events-auto cursor-pointer z-10"
          >
            <span className="font-logo text-xl sm:text-2xl md:text-3xl font-bold tracking-wider text-[#FFF9EE] drop-shadow-sm hover:text-[#C79A45] transition-colors">
              {['ಯತ್ನ', 'Yatna', 'यत्न'][currentLang] || 'ಯತ್ನ'}
            </span>
          </div>

          {/* Symmetrical Centered Navigation System (Desktop md+ only) */}
          {/* Left Wing and Right Wing have identical flex:1 so the center logo is mathematically at 50% */}
          {/* Equal gap on both sides: Distance(About, Logo) == Distance(Logo, Poojas) */}
          <div className="hidden md:flex absolute inset-0 items-center justify-center pointer-events-none px-6 lg:px-14">
            {/* Left Wing (Home, About) - flex-1, right-aligned with symmetric padding */}
            <nav
              ref={leftNavRef}
              className="flex-1 flex items-center justify-end gap-6 sm:gap-8 md:gap-10 opacity-0 pointer-events-auto pr-8 sm:pr-12 md:pr-14"
            >
              <button
                type="button"
                onClick={() => {
                  setActiveNav('Home');
                  scrollToTop();
                }}
                className={`text-xs sm:text-sm font-serif tracking-wider transition-all duration-200 cursor-pointer ${
                  activeNav === 'Home'
                    ? 'text-[#C79A45] font-semibold'
                    : 'text-[#FFF9EE]/85 hover:text-[#FFF9EE]'
                }`}
              >
                Home
              </button>
              <button
                type="button"
                onClick={scrollToAbout}
                className={`text-xs sm:text-sm font-serif tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  activeNav === 'About'
                    ? 'text-[#C79A45] font-semibold'
                    : 'text-[#FFF9EE]/85 hover:text-[#FFF9EE]'
                }`}
              >
                About
              </button>
            </nav>

            {/* Center Logo Slot: Dead center of header at 50%, with equal spacing on both sides */}
            <div
              className="w-32 md:w-44 h-8 sm:h-10 flex items-center justify-center flex-shrink-0 cursor-pointer pointer-events-auto"
              onClick={scrollToTop}
              title="Return to top"
            />

            {/* Right Wing (Poornaphala) - flex-1, left-aligned with symmetric padding */}
            <nav
              ref={rightNavRef}
              className="flex-1 flex items-center justify-start gap-6 sm:gap-8 md:gap-10 opacity-0 pointer-events-auto pl-8 sm:pl-12 md:pl-14"
            >
              {/* <button
                type="button"
                onClick={scrollToPoojas}
                className={`text-xs sm:text-sm font-serif tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  activeNav === 'Poojas'
                    ? 'text-[#C79A45] font-semibold'
                    : 'text-[#FFF9EE]/85 hover:text-[#FFF9EE]'
                }`}
              >
                Poojas
              </button> */}
              <button
                type="button"
                onClick={scrollToPoornaphala}
                className={`text-xs sm:text-sm font-serif tracking-wider transition-all duration-200 cursor-pointer whitespace-nowrap ${
                  activeNav === 'Poornaphala'
                    ? 'text-[#C79A45] font-semibold'
                    : 'text-[#FFF9EE]/85 hover:text-[#FFF9EE]'
                }`}
              >
                Poornaphala
              </button>
            </nav>
          </div>

          {/* Right Corner: Desktop Language Switcher & Mobile Menu Icon */}
          <div
            ref={langTextRef}
            className="flex items-center opacity-0 pointer-events-auto z-50"
          >
            {/* Desktop Language Switcher (Single-click cycling) */}
            <button
              type="button"
              onClick={cycleLanguage}
              title="Click to change language"
              className="hidden md:inline-block font-serif text-xs sm:text-sm text-[#FFF9EE] hover:text-[#C79A45] transition-colors cursor-pointer select-none bg-transparent border-0 p-0 tracking-wide font-medium"
            >
              {LANGUAGES[currentLang]}
            </button>

            {/* Mobile Menu Icon (Right side top on mobile) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden w-9 h-9 flex items-center justify-center text-[#FFF9EE] hover:text-[#C79A45] transition-colors cursor-pointer rounded-lg bg-black/25 backdrop-blur-xs border border-[#FFF9EE]/20 active:scale-95"
            >
              {mobileMenuOpen ? <X className="w-5 h-5 text-[#C79A45]" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer Overlay */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md md:hidden flex flex-col pt-16 px-4 pb-8"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="w-full bg-[#742C25] border border-[#C79A45]/40 rounded-2xl p-5 shadow-2xl flex flex-col space-y-5 animate-in slide-in-from-top-6 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header inside Drawer with Close */}
              <div className="flex items-center justify-between border-b border-[#FFF9EE]/15 pb-3">
                <span className="font-logo text-xl font-bold text-[#FFF9EE]">
                  {['ಯತ್ನ', 'Yatna', 'यत्न'][currentLang] || 'ಯತ್ನ'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-full bg-black/20 flex items-center justify-center text-[#FFF9EE]"
                >
                  <X className="w-4 h-4 text-[#C79A45]" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="flex flex-col space-y-2 font-serif">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('Home');
                    scrollToTop();
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left text-base py-2.5 px-3 rounded-lg flex items-center justify-between transition-colors ${
                    activeNav === 'Home'
                      ? 'bg-[#C79A45]/20 text-[#C79A45] font-bold'
                      : 'text-[#FFF9EE] hover:bg-black/15'
                  }`}
                >
                  <span>Home</span>
                  <span className="text-xs text-[#C79A45]">✦</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('About');
                    scrollToAbout();
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left text-base py-2.5 px-3 rounded-lg flex items-center justify-between transition-colors ${
                    activeNav === 'About'
                      ? 'bg-[#C79A45]/20 text-[#C79A45] font-bold'
                      : 'text-[#FFF9EE] hover:bg-black/15'
                  }`}
                >
                  <span>About</span>
                  <span className="text-xs text-[#C79A45]">✦</span>
                </button>
                {/* <button
                  type="button"
                  onClick={() => {
                    setActiveNav('Poojas');
                    scrollToPoojas();
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left text-base py-2.5 px-3 rounded-lg flex items-center justify-between transition-colors ${
                    activeNav === 'Poojas'
                      ? 'bg-[#C79A45]/20 text-[#C79A45] font-bold'
                      : 'text-[#FFF9EE] hover:bg-black/15'
                  }`}
                >
                  <span>Poojas & Sevas</span>
                  <span className="text-xs text-[#C79A45]">✦</span>
                </button> */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveNav('Poornaphala');
                    scrollToPoornaphala();
                    setMobileMenuOpen(false);
                  }}
                  className={`text-left text-base py-2.5 px-3 rounded-lg flex items-center justify-between transition-colors ${
                    activeNav === 'Poornaphala'
                      ? 'bg-[#C79A45]/20 text-[#C79A45] font-bold'
                      : 'text-[#FFF9EE] hover:bg-black/15'
                  }`}
                >
                  <span>Poornaphala</span>
                  <span className="text-xs text-[#C79A45]">✦</span>
                </button>
              </nav>

              {/* Language selection inside drawer */}
              <div className="pt-2 border-t border-[#FFF9EE]/15">
                <p className="text-[11px] font-serif text-[#FFF9EE]/60 mb-2 uppercase tracking-wider">
                  Language / ಭಾಷೆ
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGES.map((lang, idx) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        if (setLangIndex) setLangIndex(idx);
                        setInternalLang(idx);
                        setMobileMenuOpen(false);
                      }}
                      className={`py-2 px-1 text-center font-serif text-xs rounded-lg transition-all ${
                        currentLang === idx
                          ? 'bg-[#C79A45] text-[#30251F] font-bold shadow-md'
                          : 'bg-black/25 text-[#FFF9EE] hover:bg-black/40 border border-[#FFF9EE]/10'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* CENTER SCROLL-DRIVEN LOGO                                    */}
        {/* - Starts straight (0deg) at screen center                    */}
        {/* - On scroll: rotates full one round (360deg) into top center */}
        {/* - Docked size is larger (~160px) and clearly visible         */}
        {/* - Symmetrical equal gap to About and Poojas                  */}
        {/* - Color shifts to gold once placed                           */}
        {/* ============================================================ */}
        <div
          data-reveal
          className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
        >
          <div
            ref={logoWrapperRef}
            className="w-[280px] xs:w-[320px] sm:w-[380px] md:w-[420px] h-[65px] xs:h-[75px] sm:h-[85px] md:h-[95px] flex items-center justify-center origin-center pointer-events-auto cursor-pointer px-4 sm:px-0"
            onClick={scrollToTop}
          >
            <div
              ref={logoGroupRef}
              className="w-full h-full flex items-center justify-center origin-center"
            >
              <svg
                viewBox="320 160 1410 320"
                className="w-full h-full overflow-visible"
              >
                <path
                  ref={emblemPathRef}
                  d={LOGO_PATH}
                  fill="#9E3D2F"
                  className="transition-colors duration-300"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* HERO SECTION BODY: FULL PLAIN, NOTHING ELSE!                */}
        {/* Pure single-color plane per user instruction                */}
        {/* ============================================================ */}
      </div>
    </section>
  );
}
