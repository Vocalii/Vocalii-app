// Personal baseline — one rolling baseline per (user, task_type), built up over the user's first 3
// valid recordings for that task, then frozen as what later recordings compare against. See
// supabase/schema.sql's voice_baselines table. Intentionally scoped to a single established
// baseline per task — no reset, no dual baselines.
import { supabase } from './supabase';
import type { AcousticStepResult, BaselineComparison, BaselineTaskType, MetricBaselineComparison } from '../types/onboarding';

export const BASELINE_TASK_TYPES: BaselineTaskType[] = ['sustained_phonation', 'sentence', 'free_speech'];

// tongue_twister has no baseline — it's about word accuracy, not a clean repeatable acoustic
// condition the way these three are.
const PATTERN_NAME: Record<BaselineTaskType, string> = {
  sustained_phonation: 'sustained voice pattern',
  sentence: 'reading voice pattern',
  free_speech: 'natural speaking pattern',
};

function isBaselineTaskType(t: string | undefined): t is BaselineTaskType {
  return t === 'sustained_phonation' || t === 'sentence' || t === 'free_speech';
}

// 12 * log2(current / baseline) semitones between this recording's pitch and the baseline's.
function semitoneDiff(currentHz: number, baselineHz: number): number {
  return 12 * Math.log2(currentHz / baselineHz);
}

type MetricKind = 'pitch' | 'speakingPitch' | 'jitter' | 'shimmer' | 'hnr' | 'loudness';

// "Close"/"noticeable" cutoffs and the subject phrase for each metric's comparison sentence.
// Pitch's (in semitones) is the one value the spec actually gave; the other four are this
// session's own judgment calls in the same spirit — a round number comfortably inside normal
// session-to-session variation for "close", a few times that for "noticeable" — and are isolated
// here so they're easy to revisit later without touching the describe/compare logic itself.
// speakingPitch shares pitch's thresholds exactly — it's the same semitone measurement, just
// worded for the Speech Performance note (Read Aloud + Free Speech) instead of Sustained Vowel's
// Pitch bubble, so it doesn't read like a copy-pasted "Your pitch was..." from a different card.
const METRIC_THRESHOLDS: Record<MetricKind, { close: number; noticeable: number; subject: string }> = {
  pitch: { close: 1, noticeable: 3, subject: 'pitch' }, // semitones
  speakingPitch: { close: 1, noticeable: 3, subject: 'speaking pitch' }, // semitones
  jitter: { close: 0.3, noticeable: 1, subject: 'pitch steadiness' }, // percentage points
  shimmer: { close: 0.5, noticeable: 2, subject: 'loudness steadiness' }, // percentage points
  hnr: { close: 2, noticeable: 5, subject: 'voice clarity' }, // dB
  loudness: { close: 2, noticeable: 5, subject: 'loudness' }, // dB
};

// Shared by every metric's comparison (and by combinePitchBaselineComparisons' averaged diff) —
// turns a signed diff into attribute/description/diff, using that metric's own thresholds/wording.
function describeMetricDiff(kind: MetricKind, diff: number): MetricBaselineComparison {
  const { close, noticeable, subject } = METRIC_THRESHOLDS[kind];
  const abs = Math.abs(diff);
  if (abs <= close) {
    return { attribute: 'Close to Usual', description: `Your ${subject} was close to your usual range.`, diff };
  }
  const direction = diff > 0 ? 'higher' : 'lower';
  const label = direction === 'higher' ? 'Higher' : 'Lower';
  if (abs <= noticeable) {
    return { attribute: `Slightly ${label}`, description: `Your ${subject} was slightly ${direction} than your usual range.`, diff };
  }
  return { attribute: `Notably ${label}`, description: `Your ${subject} was notably ${direction} than your usual range.`, diff };
}

// Combines Read Aloud's and Free Speech's pitch comparisons into one (they're shown together
// under Speech Performance, unlike Sustained Vowel's which stays on its own near the Voice
// Function bubbles). Averages the semitone diffs once both are established; if only one is
// established that one is used as-is; if neither is, falls back to whichever learning message is
// present. Pitch-only — Read Aloud/Free Speech never have jitter/shimmer (sustained-phonation-only
// metrics), and this pill was never asked to cover HNR/loudness for those two tasks.
export function combinePitchBaselineComparisons(comparisons: (BaselineComparison | undefined)[]): BaselineComparison | null {
  const present = comparisons.filter((c): c is BaselineComparison => !!c);
  if (present.length === 0) return null;
  const established = present.filter((c): c is BaselineComparison & { semitoneDiff: number } => c.status === 'established' && c.semitoneDiff != null);
  if (established.length === 0) {
    return present.find(c => c.status === 'learning') ?? present[0];
  }
  const avgDiff = established.reduce((sum, c) => sum + c.semitoneDiff, 0) / established.length;
  const pitch = describeMetricDiff('speakingPitch', avgDiff);
  return { status: 'established', attribute: pitch.attribute, description: pitch.description, semitoneDiff: pitch.diff };
}

export type BaselineTone = 'higher' | 'lower' | 'average';
export interface BaselineBadge { text: string; color: string; tone: BaselineTone }

// Plain-language badge for a BaselineComparison as a whole — used for the "Learning Baseline
// (X/3)" state (shown once per task, since all 5 metrics share one recording_count) and for the
// Speech Performance note (pitch-only, see combinePitchBaselineComparisons). Collapses the 5-way
// Slightly/Notably Higher/Lower attribute down to 3 states. Colored by direction, not a value
// judgment, matching the old CircleMetric delta: higher = green, lower = rose, at/learning =
// neutral. `tone` picks the icon (BaselinePill/SpeechBaselineNote, VoiceFunctionSection.tsx) —
// same ArrowUp/ArrowDown/Minus used for the Own My Voice goal trend on the home page
// (GoalProgressCard.tsx).
export function baselineBadge(comparison: BaselineComparison | null): BaselineBadge | null {
  if (!comparison) return null;
  if (comparison.status === 'learning') {
    return { text: `Learning Baseline (${comparison.recordingCount ?? '?'}/3)`, color: '#71717a', tone: 'average' };
  }
  const diff = comparison.semitoneDiff ?? 0;
  if (Math.abs(diff) <= 1) return { text: 'At Baseline', color: '#a1a1aa', tone: 'average' };
  return diff > 0
    ? { text: 'Higher than Baseline', color: '#34d399', tone: 'higher' }
    : { text: 'Lower than Baseline', color: '#fb7185', tone: 'lower' };
}

// Same 3-state collapse as baselineBadge, but for one metric inside an established comparison's
// `metrics` map — used for Steadiness/Quality/Volume's own badges (Pitch's reuses baselineBadge
// on the whole comparison, which is equivalent since it mirrors metrics.pitch at the top level).
export function metricBaselineBadge(metric: MetricBaselineComparison | undefined): BaselineBadge | null {
  if (!metric) return null;
  if (metric.attribute === 'Close to Usual') return { text: 'At Baseline', color: '#a1a1aa', tone: 'average' };
  return metric.attribute.includes('Higher')
    ? { text: 'Higher than Baseline', color: '#34d399', tone: 'higher' }
    : { text: 'Lower than Baseline', color: '#fb7185', tone: 'lower' };
}

// null/undefined this session leaves the stored average untouched (e.g. CPPS, which the service
// doesn't compute yet) rather than pulling it toward zero.
function nextAverage(oldAvg: number | null, newCount: number, value: number | null | undefined): number | null {
  if (value == null) return oldAvg;
  if (oldAvg == null) return value;
  return oldAvg + (value - oldAvg) / newCount;
}

// Updates (or creates) the user's rolling baseline for one valid recording, then returns the
// resulting learning/comparison state for that task. An established baseline's columns are never
// modified again — only read, for each metric's comparison. Each metric compares independently:
// one missing this recording (e.g. no pitch reading) doesn't block the others from still showing.
async function updateBaseline(userId: string, taskType: BaselineTaskType, step: AcousticStepResult): Promise<BaselineComparison> {
  const { data: existing } = await supabase
    .from('voice_baselines')
    .select('*')
    .eq('user_id', userId)
    .eq('task_type', taskType)
    .maybeSingle();

  if (existing?.established) {
    const metrics: BaselineComparison['metrics'] = {};
    if (step.medianF0Hz != null && existing.baseline_median_f0_hz != null) {
      metrics.pitch = describeMetricDiff('pitch', semitoneDiff(step.medianF0Hz, existing.baseline_median_f0_hz));
    }
    if (step.jitterLocalPercent != null && existing.baseline_jitter_percent != null) {
      metrics.jitter = describeMetricDiff('jitter', step.jitterLocalPercent - existing.baseline_jitter_percent);
    }
    if (step.shimmerLocalPercent != null && existing.baseline_shimmer_percent != null) {
      metrics.shimmer = describeMetricDiff('shimmer', step.shimmerLocalPercent - existing.baseline_shimmer_percent);
    }
    if (step.meanHnrDb != null && existing.baseline_hnr_db != null) {
      metrics.hnr = describeMetricDiff('hnr', step.meanHnrDb - existing.baseline_hnr_db);
    }
    if (step.relativeLevelDbfs != null && existing.baseline_loudness_dbfs != null) {
      metrics.loudness = describeMetricDiff('loudness', step.relativeLevelDbfs - existing.baseline_loudness_dbfs);
    }
    return {
      status: 'established',
      metrics,
      ...(metrics.pitch && { attribute: metrics.pitch.attribute, description: metrics.pitch.description, semitoneDiff: metrics.pitch.diff }),
    };
  }

  const newCount = (existing?.recording_count ?? 0) + 1;
  const established = newCount >= 3;
  const fields = {
    baseline_median_f0_hz: nextAverage(existing?.baseline_median_f0_hz ?? null, newCount, step.medianF0Hz),
    baseline_jitter_percent: nextAverage(existing?.baseline_jitter_percent ?? null, newCount, step.jitterLocalPercent),
    baseline_shimmer_percent: nextAverage(existing?.baseline_shimmer_percent ?? null, newCount, step.shimmerLocalPercent),
    baseline_hnr_db: nextAverage(existing?.baseline_hnr_db ?? null, newCount, step.meanHnrDb),
    baseline_cpps_db: existing?.baseline_cpps_db ?? null,
    baseline_loudness_dbfs: nextAverage(existing?.baseline_loudness_dbfs ?? null, newCount, step.relativeLevelDbfs),
    recording_count: newCount,
    established,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    await supabase.from('voice_baselines').update(fields).eq('user_id', userId).eq('task_type', taskType);
  } else {
    await supabase.from('voice_baselines').insert({ user_id: userId, task_type: taskType, ...fields });
  }

  if (established) {
    return {
      status: 'established',
      attribute: 'Baseline Set',
      description: `Vocalii has learned your ${PATTERN_NAME[taskType]} — future recordings will compare against it.`,
    };
  }
  return {
    status: 'learning',
    learningMessage: `Vocalii is learning your ${PATTERN_NAME[taskType]}. Recording ${newCount} of 3.`,
    recordingCount: newCount,
  };
}

// Mutates each eligible step's `baselineComparison` in place. Call once per save, before the
// report is inserted, so the comparison is a snapshot of the baseline at save time rather than
// something recomputed later against a baseline that's since moved on.
export async function applyPersonalBaselines(userId: string, steps: AcousticStepResult[]): Promise<void> {
  for (const step of steps) {
    if (step.qualityMessage || !isBaselineTaskType(step.taskType)) continue;
    step.baselineComparison = await updateBaseline(userId, step.taskType, step);
  }
}
