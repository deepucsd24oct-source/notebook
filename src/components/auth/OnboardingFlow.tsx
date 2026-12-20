import { useState } from 'react';
import { ArrowRight, BookOpen, CheckSquare, Layers } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import calmHeroImg from '../../assets/images/character_calm_hero_1797757538466.jpg';
import notesIdeaImg from '../../assets/images/character_notes_idea_1797757538471.jpg';
import tasksFlowImg from '../../assets/images/character_tasks_flow_1797757539581.jpg';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    icon: BookOpen,
    image: notesIdeaImg,
    cardBg: 'bg-[#EAF9E7] text-[#013237]',
    kicker: '01 · Capture',
    title: 'Capture Everything',
    description: 'Save your thoughts, ideas, documents, voice memos, drawings, and photos the moment they happen.',
  },
  {
    icon: CheckSquare,
    image: tasksFlowImg,
    cardBg: 'bg-[#C0E6BA] text-[#013237]',
    kicker: '02 · Organize',
    title: 'Organize Your Life',
    description: 'Manage structured notes, prioritized tasks, timely reminders, and daily expenses in ₹ with calm clarity.',
  },
  {
    icon: Layers,
    image: calmHeroImg,
    cardBg: 'bg-[#C0E6BA] text-[#013237]',
    kicker: '03 · Unified Space',
    title: 'Everything in One Place',
    description: 'Access your entire personal workspace offline or synced securely across your devices whenever you need it.',
  },
];

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const current = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  return (
    <div className="min-h-screen w-full nb-canvas flex flex-col justify-between p-6 md:p-10">
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark size={34} />
          <span className="font-display font-bold text-base tracking-tight">NOTEBOOK</span>
        </div>
        <button
          type="button"
          onClick={onComplete}
          className="min-h-[44px] px-4 rounded-full text-sm font-medium opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
        >
          Skip
        </button>
      </div>

      <div className="max-w-xl w-full mx-auto my-auto py-8 nb-animate-in" key={step}>
        <div
          className={`rounded-[2rem] p-7 md:p-10 space-y-5 relative overflow-hidden ${current.cardBg}`}
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          <div className="space-y-2 relative z-10 text-center">
            <p className="text-xs font-mono-num tracking-wide opacity-70">{current.kicker}</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              {current.title}
            </h2>
            <p className="text-sm leading-relaxed opacity-80 max-w-md mx-auto">{current.description}</p>
          </div>

          <div className="flex justify-center pt-1">
            <img
              src={current.image}
              alt={current.title}
              className="w-56 h-64 md:w-64 md:h-72 object-contain rounded-2xl nb-float"
            />
          </div>

          <div className="flex items-center justify-center gap-2 pt-1 relative z-10" role="tablist" aria-label="Onboarding pages">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Go to page ${i + 1}`}
                aria-selected={i === step}
                onClick={() => setStep(i)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  i === step ? 'w-8 bg-[#013237]' : 'w-2 bg-[#4CA771]/50'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-xl w-full mx-auto flex items-center gap-3">
        {step > 0 && (
          <button
            type="button"
            onClick={() => setStep((s) => s - 1)}
            className="nb-btn-secondary min-h-[50px] px-7 rounded-full text-sm font-semibold cursor-pointer"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() => (isLast ? onComplete() : setStep((s) => s + 1))}
          className="nb-btn-primary flex-1 min-h-[50px] px-7 rounded-full text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{isLast ? 'Start' : 'Next'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
