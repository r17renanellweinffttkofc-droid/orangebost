import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(12);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const duration = 1450;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const next = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(next);
      if (elapsed >= duration) {
        window.clearInterval(timer);
        setFading(true);
        window.setTimeout(onComplete, 260);
      }
    }, 40);

    // Hard safety fallback so splash screen can never stall
    const safety = window.setTimeout(() => {
      window.clearInterval(timer);
      onComplete();
    }, 2400);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(safety);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0A0A0A] transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        aria-hidden="true"
        className="absolute w-[420px] h-[420px] rounded-full bg-[#FF7900]/15 blur-[110px] animate-splash-glow pointer-events-none"
      />

      <div className="relative flex flex-col items-center gap-6 px-6 text-center">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-2xl bg-gradient-to-tr from-[#FF7900]/40 via-transparent to-[#FF9A24]/30 blur-md"
          />
          <BrandLogo size="xl" className="relative rounded-2xl shadow-2xl shadow-black/80" />
        </div>

        <div className="space-y-1.5">
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wider text-white">
            ORAGE <span className="text-[#FF7900]">BOOST</span>
          </h1>
          <p className="font-mono-tabular text-xs sm:text-sm tracking-[0.28em] text-[#BDBDBD]">
            GAMING PERFORMANCE
          </p>
        </div>

        <div className="w-60 sm:w-72 space-y-2 pt-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C1C1C]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF7900] to-[#FF9A24] transition-all duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-[#8A8A8A] tabular-nums">
            Inicializando módulos locais · {progress}%
          </p>
        </div>
      </div>
    </div>
  );
}
