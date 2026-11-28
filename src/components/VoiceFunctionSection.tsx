import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import type { VoiceFunctionSummary } from '../lib/sectionAnalysis';
import type { MetricInterpretation } from '../types/onboarding';
import { loudnessLevel, type LoudnessLevel } from '../lib/voiceAnalysis';
import { baselineBadge, metricBaselineBadge, type BaselineBadge } from '../lib/personalBaseline';

const COLORS = { pitch: '#21e8ff', steadiness: '#818cf8', quality: '#a78bfa', volume: '#34d399' };

// Volume has no backend interpretation yet (see interpretation_rules.py — jitter/shimmer/hnr/cpps/
// pitch only, no absolute "good" loudness without a baseline). Reuses the existing client-side
// Low/Medium/High bucket so Volume still gets a headline consistent with the other three cards.
const VOLUME_COPY: Record<LoudnessLevel, string> = {
  Low: 'Your recording was on the quieter side this session.',
  Medium: 'Your recording was at a comfortable loudness this session.',
  High: 'Your recording was strong and clearly projected this session.',
};

// Jitter and shimmer are measured separately but shown as one "Steadiness" card — when they
// disagree, the less-steady reading is the one worth surfacing as the headline.
const SEVERITY: Record<string, number> = { 'Very Steady': 0, 'Mostly Steady': 1, 'Some Variation': 2 };
function worseOf(a?: MetricInterpretation, b?: MetricInterpretation): MetricInterpretation | undefined {
  if (!a) return b;
  if (!b) return a;
  return (SEVERITY[b.attribute] ?? 0) > (SEVERITY[a.attribute] ?? 0) ? b : a;
}

// Same ArrowUp/ArrowDown/Minus trend icons as the Own My Voice goal card on the home page
// (GoalProgressCard.tsx) — higher/lower/at-baseline instead of improving/needs-support/steady.
const TONE_ICON = { higher: ArrowUp, lower: ArrowDown, average: Minus };

// Color-tinted pill for a baselineBadge()/metricBaselineBadge() result — used for the
// Pitch/Steadiness/Quality/Volume bubbles' own established-state badges. Shows just the
// direction icon at rest; hovering (or tapping, for touch) expands it to reveal the full text
// alongside the icon. The section-wide "still learning" indicator uses SpeechBaselineNote
// instead (see below) — there's no icon that reads as "still learning" the way Minus/the arrows
// read as a comparison result, so it's a full sentence there rather than a collapsed pill.
export function BaselinePill({ badge }: { badge: BaselineBadge }) {
  const [tapped, setTapped] = useState(false);
  const Icon = TONE_ICON[badge.tone];
  return (
    <button
      type="button"
      onClick={() => setTapped(t => !t)}
      className="group inline-flex items-center gap-1.5 rounded-full whitespace-nowrap cursor-pointer transition-colors duration-150 px-2 py-[3px]"
      style={{ color: badge.color, background: `${badge.color}14`, border: `1px solid ${badge.color}35` }}
    >
      <Icon className="w-3 h-3 flex-shrink-0" strokeWidth={2.5} />
      <span
        className={`text-[9.5px] font-mono tracking-wide overflow-hidden transition-all duration-200 ${tapped ? 'max-w-[140px] opacity-100' : 'max-w-0 opacity-0 group-hover:max-w-[140px] group-hover:opacity-100'}`}
      >
        {badge.text}
      </span>
    </button>
  );
}

// Always a full sentence (the comparison's own learningMessage/description, not the short badge
// text), never collapsed or hover-gated — colored/iconed by direction for a quick visual read.
// Used for two different "share one state" cases that don't fit a single bubble: the Voice
// Function section's "still learning" indicator (all 5 metrics share one recording_count, so a
// per-bubble pill would just repeat itself) and Speech Performance's combined Read Aloud + Free
// Speech indicator (shown above the stats box) in both its learning and established states.
export function SpeechBaselineNote({ badge, text }: { badge: BaselineBadge; text: string }) {
  const Icon = TONE_ICON[badge.tone];
  return (
    <div
      className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 max-w-[420px] mx-auto"
      style={{ color: badge.color, background: `${badge.color}0f`, border: `1px solid ${badge.color}30` }}
    >
      <Icon className="w-3.5 h-3.5 flex-shrink-0 mt-[1px]" strokeWidth={2.5} />
      <p className="text-[11px] font-light leading-snug text-left">{text}</p>
    </div>
  );
}

// Same bubble as ReportsPage.tsx's CircleMetric (radial-gradient glow, spring hover scale), but the
// headline is the rules-based attribute (e.g. "Clear") instead of the raw number — hovering (or
// tapping, for touch) swaps it for the plain-language description plus the raw value in small type.
// Text styling matches the card version this replaced (font-light tracking-tight headline, zinc-300
// body, font-mono tabular-nums raw value) just sized down to actually fit inside the circle.
function MetricCircle({
  label, color, attribute, description, rawValue, rawUnit, badge,
}: {
  label: string; color: string; attribute: string; description: string; rawValue: string; rawUnit: string;
  badge?: BaselineBadge | null;
}) {
  const [tapped, setTapped] = useState(false);
  return (
    <div className="flex flex-col items-center gap-2.5 group" onClick={() => setTapped(t => !t)}>
      <motion.div
        whileHover={{ scale: 1.07 }}
        transition={{ type: 'spring', stiffness: 350, damping: 20 }}
        className="w-[92px] h-[92px] sm:w-[118px] sm:h-[118px] rounded-full flex flex-col items-center justify-center gap-0.5 cursor-pointer relative overflow-hidden"
        style={{
          background: `radial-gradient(circle at 38% 32%, ${color}22 0%, ${color}08 100%)`,
          border: `1px solid ${color}40`,
          boxShadow: `0 0 28px ${color}12, inset 0 0 20px ${color}08`,
        }}
      >
        <div className={`flex flex-col items-center gap-0.5 px-3 text-center transition-opacity duration-150 group-hover:opacity-0 ${tapped ? 'opacity-0' : ''}`}>
          <span className="text-[13px] sm:text-[15px] font-light tracking-tight leading-tight" style={{ color }}>{attribute}</span>
        </div>
        <div className={`absolute inset-0 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 px-3 text-center ${tapped ? 'opacity-100' : ''}`}>
          <p className="text-[8.5px] sm:text-[9px] leading-snug font-light text-zinc-300 line-clamp-4">{description}</p>
          <span className="flex items-baseline gap-0.5">
            <span className="text-[9px] font-mono tabular-nums" style={{ color: `${color}99` }}>{rawValue}</span>
            <span className="text-[7px] font-mono" style={{ color, opacity: 0.5 }}>{rawUnit}</span>
          </span>
        </div>
      </motion.div>
      <span className="text-[9px] font-mono text-zinc-500 tracking-widest uppercase">{label}</span>
      {badge && <BaselinePill badge={badge} />}
    </div>
  );
}

// Free-floating — no card shell. One session-wide number per metric instead of a per-step
// breakdown (see summarizeVoiceFunction in sectionAnalysis.ts), reusing the old acoustic score
// circle look.
export default function VoiceFunctionSection({ summary }: { summary: VoiceFunctionSummary | null }) {
  if (!summary) return null;
  const { interpretations } = summary;
  const steadiness = worseOf(interpretations.jitter, interpretations.shimmer);
  const volumeLevel = summary.volumeDbfs != null ? loudnessLevel(summary.volumeDbfs) : null;

  // All 5 tracked metrics for Sustained Vowel share one recording_count/established state, so
  // while still learning this shows once for the whole section rather than once per bubble.
  // Once established, each bubble gets its own badge instead (see metricBaselineBadge) — no
  // single section-wide pill in that state.
  const comparison = summary.pitchBaselineComparison;
  const learningBadge = comparison?.status === 'learning' ? baselineBadge(comparison) : null;
  const metrics = comparison?.status === 'established' ? comparison.metrics : undefined;
  const pitchBadge = metrics ? metricBaselineBadge(metrics.pitch) : null;
  // Steadiness's headline already picks whichever of jitter/shimmer reads "worse" — its baseline
  // badge mirrors that by picking whichever deviates more from its own baseline this session.
  const steadinessMetric = metrics
    ? (Math.abs(metrics.jitter?.diff ?? 0) >= Math.abs(metrics.shimmer?.diff ?? 0) ? metrics.jitter ?? metrics.shimmer : metrics.shimmer ?? metrics.jitter)
    : undefined;
  const steadinessBadge = metrics ? metricBaselineBadge(steadinessMetric) : null;
  const qualityBadge = metrics ? metricBaselineBadge(metrics.hnr) : null;
  const volumeBadge = metrics ? metricBaselineBadge(metrics.loudness) : null;

  return (
    <div className="w-full flex flex-col gap-3.5">
      <span className="text-[9px] font-mono tracking-widest uppercase text-zinc-500 text-center">Voice Function</span>
      <div className="grid grid-cols-2 sm:grid-cols-4 justify-items-center gap-3">
        {summary.pitchHz != null && interpretations.pitch && (
          <MetricCircle
            label="Pitch" color={COLORS.pitch}
            attribute={interpretations.pitch.attribute} description={interpretations.pitch.description}
            rawValue={`${Math.round(summary.pitchHz)}`} rawUnit="Hz"
            badge={pitchBadge}
          />
        )}
        {steadiness && (
          <MetricCircle
            label="Steadiness" color={COLORS.steadiness}
            attribute={steadiness.attribute} description={steadiness.description}
            rawValue={`${summary.jitterPercent?.toFixed(2) ?? '—'}/${summary.shimmerPercent?.toFixed(2) ?? '—'}`}
            rawUnit="%"
            badge={steadinessBadge}
          />
        )}
        {summary.hnrDb != null && interpretations.hnr && (
          <MetricCircle
            label="Quality" color={COLORS.quality}
            attribute={interpretations.hnr.attribute} description={interpretations.hnr.description}
            rawValue={summary.hnrDb.toFixed(1)} rawUnit="dB"
            badge={qualityBadge}
          />
        )}
        {summary.volumeDbfs != null && volumeLevel && (
          summary.estimatedSplDb != null ? (
            <MetricCircle
              label="Volume" color={COLORS.volume}
              attribute={`Est. ~${summary.estimatedSplDb} dB SPL`}
              description="Estimated loudness for this session, calibrated against a reference tone — not a precise clinical measurement."
              rawValue={`${Math.round(summary.volumeDbfs)}`} rawUnit="dBFS"
              badge={volumeBadge}
            />
          ) : (
            <MetricCircle
              label="Volume" color={COLORS.volume}
              attribute={volumeLevel} description={VOLUME_COPY[volumeLevel]}
              rawValue={`${Math.round(summary.volumeDbfs)}`} rawUnit="dBFS"
              badge={volumeBadge}
            />
          )
        )}
      </div>
      {learningBadge && comparison?.status === 'learning' && (
        <SpeechBaselineNote badge={learningBadge} text={comparison.learningMessage ?? learningBadge.text} />
      )}
      {summary.referenceComparisons.length > 0 && (
        <div className="flex flex-col gap-1 w-full max-w-[420px] mx-auto">
          {summary.referenceComparisons.map(({ label, comparison }) => (
            <div key={label} className="flex items-baseline gap-2 text-[10px]">
              <span className="font-mono uppercase tracking-wide text-zinc-500 shrink-0">{label}</span>
              <span className="text-zinc-400 font-light leading-snug">{comparison.description}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
