import React from 'react';
import { ArrowLeft, ArrowRight, Clock, Sparkles, Mountain, Waves } from 'lucide-react';
import { VoiceReference } from '../../types/onboarding';
import OnboardingLogo from './OnboardingLogo';
import OnboardingStepProgress from './OnboardingStepProgress';

interface Props {
  value: VoiceReference | null;
  onChange: (reference: VoiceReference | null) => void;
  onNext: () => void;
  onBack: () => void;
  step: number;
  totalSteps: number;
}

type OptionId = 'none' | VoiceReference;

export const VOICE_REFERENCE_OPTIONS: { id: OptionId; label: string; description: string; icon: React.ReactNode }[] = [
  { id: 'none', label: 'No — compare me with my voice over time', description: "We'll track how your voice changes against your own past recordings only.", icon: <Clock className="w-5 h-5" /> },
  { id: 'feminine_typical', label: 'Feminine-typical reference', description: 'Compare your pitch against a feminine-typical speaking range.', icon: <Sparkles className="w-5 h-5" /> },
  { id: 'masculine_typical', label: 'Masculine-typical reference', description: 'Compare your pitch against a masculine-typical speaking range.', icon: <Mountain className="w-5 h-5" /> },
  { id: 'neutral', label: 'Gender-neutral reference', description: 'Compare your pitch against a gender-neutral speaking range.', icon: <Waves className="w-5 h-5" /> },
];

export default function ScreenVoiceReference({ value, onChange, onNext, onBack, step, totalSteps }: Props) {
  const selected: OptionId = value ?? 'none';

  return (
    <div className="min-h-screen bg-[#090b0e] text-zinc-100 flex items-stretch font-sans overflow-hidden">

      {/* Ambient glows */}
      <div className="fixed top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full bg-[#17A9C9]/8 blur-[160px] pointer-events-none" />
      <div className="fixed bottom-[-10%] left-[-5%] w-[400px] h-[400px] rounded-full bg-violet-600/8 blur-[120px] pointer-events-none" />

      <div className="flex flex-col w-full px-10 sm:px-16 py-12 relative z-10 max-w-2xl mx-auto">

        <div className="mb-8">
          <OnboardingLogo />
        </div>

        <div className="mb-10">
          <OnboardingStepProgress step={step} totalSteps={totalSteps} />
        </div>

        <div className="mb-8">
          <h1 className="text-2xl font-light font-display text-white leading-tight tracking-tight mb-1">
            Voice Expression Reference
          </h1>
          <p className="text-xs text-zinc-500">
            Would you like pitch feedback compared with a particular voice expression reference? This is entirely optional.
          </p>
        </div>

        <div className="flex-1 flex flex-col gap-3">
          {VOICE_REFERENCE_OPTIONS.map(option => {
            const isSelected = selected === option.id;
            return (
              <button
                key={option.id}
                onClick={() => onChange(option.id === 'none' ? null : option.id)}
                className={`flex items-center gap-4 px-5 py-4 rounded-2xl border text-left transition-all duration-200 select-none cursor-pointer ${!isSelected ? 'bg-[#13161c] hover:bg-[#1c2028]' : ''}`}
                style={isSelected ? {
                  background: 'linear-gradient(135deg, rgba(33,232,255,0.12) 0%, rgba(33,232,255,0.05) 100%)',
                  borderColor: 'rgba(33,232,255,0.4)',
                  boxShadow: '0 0 24px rgba(33,232,255,0.1), inset 0 1px 0 rgba(33,232,255,0.15)',
                } : {
                  borderColor: 'rgba(39,39,42,0.8)',
                }}
              >
                <div className={`flex-shrink-0 transition-colors duration-200 ${isSelected ? 'text-[#21e8ff]' : 'text-zinc-600'}`}>
                  {option.icon}
                </div>
                <div>
                  <p className={`text-sm font-medium transition-colors duration-200 ${isSelected ? 'text-white' : 'text-zinc-300'}`}>
                    {option.label}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">{option.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-zinc-600 mt-6">
          You can change this anytime in your profile settings. If you skip this, no reference comparison will ever be shown.
        </p>

        <div className="flex items-center justify-between mt-6">
          <button
            onClick={onBack}
            className="flex items-center justify-center w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4 text-zinc-400" />
          </button>

          <button
            onClick={onNext}
            className="flex items-center justify-center gap-1.5 h-12 px-6 rounded-xl transition-all duration-300 group bg-gradient-to-r from-[#17A9C9]/25 to-[#17A9C9]/10 hover:from-[#17A9C9]/35 hover:to-[#17A9C9]/15 border border-[#17A9C9]/60 hover:border-[#17A9C9]/80 shadow-[0_0_20px_rgba(23,169,201,0.12)] cursor-pointer"
          >
            <span className="text-[12px] tracking-widest uppercase font-medium text-cyan-300 group-hover:text-[#21e8ff] transition-colors duration-300">
              Continue
            </span>
            <ArrowRight className="w-4 h-4 text-cyan-300 group-hover:text-[#21e8ff] transition-colors duration-300" />
          </button>
        </div>

      </div>
    </div>
  );
}
