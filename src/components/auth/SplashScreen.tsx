import { useEffect } from 'react';
import { BrandMark } from '../ui/BrandMark';
import calmHeroImg from '../../assets/images/character_calm_hero_1797757538466.jpg';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(onFinish, 950);
    return () => window.clearTimeout(timer);
  }, [onFinish]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-6 nb-canvas nb-animate-in">
      <div className="flex flex-col items-center text-center gap-5 max-w-sm">
        <div className="w-40 h-44 rounded-[2rem] bg-[#C0E6BA] overflow-hidden flex items-center justify-center nb-float" style={{ boxShadow: 'var(--shadow-card)' }}>
          <img src={calmHeroImg} alt="NOTEBOOK calm illustration" className="w-full h-full object-cover" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <BrandMark size={28} />
            <h1 className="font-display text-3xl font-bold tracking-tight">NOTEBOOK</h1>
          </div>
          <p className="text-sm opacity-70">Your Life. Your Notes. Your Space.</p>
        </div>
        <div className="w-40 h-1.5 rounded-full overflow-hidden bg-[#C0E6BA] dark:bg-[#C0E6BA]/25 mt-2">
          <div className="h-full w-1/2 rounded-full bg-[#4CA771] nb-loading-bar" />
        </div>
      </div>
    </div>
  );
}
