import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, RotateCcw, SkipForward } from 'lucide-react';
import { useHackmate } from '../../context/ProjectContext';
import { HackmateHubCanvas } from '../three/HackmateHubCanvas';

const INTRO_STORAGE_KEY = 'hackmate_intro_seen_v1';

const INTRO_CAPTIONS: Record<number, string> = {
  1: 'Initializing HACKMATE 3D emblem',
  2: 'Transforming emblem into title',
  3: 'Revealing spatial workspace hub',
  4: 'Preparing welcome experience',
  5: 'Ready to launch',
};

export const WelcomePage: React.FC = () => {
  const { navigate } = useHackmate();

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [isIntroPlaying, setIsIntroPlaying] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (prefersReducedMotion) return false;
    return !window.localStorage.getItem(INTRO_STORAGE_KEY);
  });

  const [introStage, setIntroStage] = useState<number>(() => {
    if (typeof window === 'undefined') return 1;
    if (prefersReducedMotion) return 5;
    return window.localStorage.getItem(INTRO_STORAGE_KEY) ? 5 : 1;
  });

  const [isTransitioningOut, setIsTransitioningOut] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearIntroTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const runIntroSequence = useCallback(() => {
    clearIntroTimers();
    setIsIntroPlaying(true);
    setIntroStage(1);

    const schedule = [
      { stage: 2, delay: 750 },
      { stage: 3, delay: 1450 },
      { stage: 4, delay: 2050 },
      { stage: 5, delay: 2550 },
    ];

    schedule.forEach(({ stage, delay }) => {
      const id = window.setTimeout(() => {
        setIntroStage(stage);
        if (stage === 5) {
          setIsIntroPlaying(false);
          try {
            window.localStorage.setItem(INTRO_STORAGE_KEY, '1');
          } catch {
            // ignore storage errors
          }
        }
      }, delay);
      timersRef.current.push(id);
    });
  }, [clearIntroTimers]);

  useEffect(() => {
    if (isIntroPlaying) {
      runIntroSequence();
    }
    return () => clearIntroTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSkipIntro = () => {
    clearIntroTimers();
    setIntroStage(5);
    setIsIntroPlaying(false);
    try {
      window.localStorage.setItem(INTRO_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleGetStarted = () => {
    if (isTransitioningOut) return;
    if (prefersReducedMotion) {
      navigate('/workspace');
      return;
    }
    setIsTransitioningOut(true);
    const id = window.setTimeout(() => {
      navigate('/workspace');
    }, 450);
    timersRef.current.push(id);
  };

  const showLogoCrest = introStage === 1 || introStage === 2;
  const showTitle = introStage >= 2;
  const showWelcomeCopy = introStage >= 4;
  const showGetStarted = introStage >= 5;

  return (
    <div
      className={`relative w-full min-h-screen h-screen overflow-hidden bg-[#F5EFE3] text-[#172A43] transition-opacity duration-500 ${
        isTransitioningOut ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Full-viewport 3D Spatial Environment */}
      <div className="absolute inset-0 z-0">
        <HackmateHubCanvas
          introStage={introStage}
          isIntroPlaying={isIntroPlaying}
          isTransitioningOut={isTransitioningOut}
        />
      </div>

      {/* Top minimal header strip (Brand + Intro control only — no 5-module navigation) */}
      <header className="relative z-30 max-w-[1440px] mx-auto px-6 sm:px-10 pt-6 flex items-center justify-between gap-4">
        <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#172A43] whitespace-nowrap shrink-0">
          HACKMATE
        </span>

        {isIntroPlaying ? (
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block px-3.5 py-2 rounded-xl bg-[#FAF7F0]/92 border border-[#172A43]/14 text-xs font-medium text-[#172A43]">
              {INTRO_CAPTIONS[introStage] ?? 'Preparing scene'}
            </span>
            <button
              type="button"
              onClick={handleSkipIntro}
              className="btn-coral px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              Skip Introduction
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={runIntroSequence}
            className="px-4 py-2 rounded-xl bg-[#FAF7F0]/92 hover:bg-[#FAF7F0] border border-[#172A43]/18 text-xs sm:text-sm font-medium text-[#172A43] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay Introduction
          </button>
        )}
      </header>

      {/* Center Stage: Animated 3D Logo Crest -> HACKMATE Title -> Welcome Message & GET STARTED */}
      <main className="relative z-20 h-[calc(100vh-88px)] flex flex-col items-center justify-between px-5 sm:px-8 pt-4 pb-10 sm:pb-14 pointer-events-none">
        {/* Upper Center: Logo morph + Brand & Welcome Message */}
        <div className="max-w-2xl mx-auto text-center flex flex-col items-center">
          {/* Stage 1-2 Animated 3D HACKMATE Logo Emblem (also visible in WebGL fallback) */}
          <div
            aria-hidden="true"
            className={`transition-all duration-700 ease-out perspective-1200 ${
              showLogoCrest
                ? introStage === 1
                  ? 'opacity-100 scale-100 translate-y-16'
                  : 'opacity-0 scale-75 -translate-y-4'
                : 'opacity-0 scale-50 -translate-y-8 pointer-events-none h-0 overflow-hidden'
            }`}
          >
            <div className="w-20 h-20 rounded-2xl bg-[#172A43] text-[#F5EFE3] flex items-center justify-center shadow-2xl border border-[#F5EFE3]/25 preserve-3d">
              <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none">
                <polygon
                  points="32,4 56,18 56,46 32,60 8,46 8,18"
                  stroke="#9DC2E6"
                  strokeWidth="2.5"
                />
                <path
                  d="M22 20V44M42 20V44M22 32H42"
                  stroke="#F5EFE3"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* Stage 2+: Final HACKMATE Title */}
          <div
            className={`transition-all duration-700 ease-out ${
              showTitle
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-6 scale-95'
            }`}
          >
            <div className="text-xs sm:text-sm font-medium tracking-wide text-[#4A5F7A] mb-2">
              AI-Powered Smart Hackathon Assistant
            </div>

            <h1
              className="font-display font-bold tracking-tight text-[#172A43] leading-none"
              style={{ fontSize: 'clamp(2.85rem, 5.6vw, 4.75rem)', textWrap: 'balance' }}
            >
              HACKMATE
            </h1>
          </div>

          {/* Stage 4+: Welcome Heading & Tagline */}
          <div
            className={`mt-4 transition-all duration-700 ease-out ${
              showWelcomeCopy
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-4'
            }`}
          >
            <p className="font-display text-lg sm:text-2xl font-semibold text-[#172A43]">
              Welcome to HACKMATE
            </p>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-[#394D66] max-w-md mx-auto">
              Build smarter. Collaborate better. Win together.
            </p>
          </div>
        </div>

        {/* Bottom Center Focal CTA: 3D Glass-like GET STARTED Button */}
        <div
          className={`flex flex-col items-center gap-3 transition-all duration-700 ease-out ${
            showGetStarted
              ? 'opacity-100 translate-y-0 pointer-events-auto'
              : 'opacity-0 translate-y-6 pointer-events-none'
          }`}
        >
          <div className="p-1.5 rounded-[22px] bg-[#FAF7F0]/75 border border-[#172A43]/16 shadow-xl">
            <button
              type="button"
              onClick={handleGetStarted}
              className={`btn-coral-glass px-9 py-4 rounded-2xl text-sm sm:text-base font-bold tracking-wider inline-flex items-center gap-3 cursor-pointer whitespace-nowrap shrink-0 ${
                isTransitioningOut ? 'scale-95 opacity-80' : ''
              }`}
            >
              GET STARTED
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs font-medium text-[#4A5F7A] bg-[#F5EFE3]/85 px-3 py-1 rounded-lg">
            Enter your hackathon command workspace
          </p>
        </div>
      </main>
    </div>
  );
};
