import { ArrowLeft, ArrowRight, Play, Sparkles } from 'lucide-react';
import {
  GPSSolution2D,
  Point2D,
  Satellite2D,
  SPEED_OF_LIGHT_M_PER_US,
} from '../engine/gpsMath';
import { Language, TranslationBundle } from '../i18n/translations';
import { LabStage, ThemeMode } from '../types/ui';
import { TrilaterationCanvas2D } from './TrilaterationCanvas2D';

interface StoryModePageProps {
  t: TranslationBundle;
  language: Language;
  theme: ThemeMode;
  activeStage: LabStage;
  onSelectStage: (stage: LabStage) => void;
  onGoToLab: () => void;
  satellites2D: Satellite2D[];
  trueReceiver: Point2D;
  solution2D: GPSSolution2D;
  clockBiasUs: number;
  onChangeClockBias: (val: number) => void;
  solveClockBias: boolean;
  onTriggerFixAnimation: () => void;
  relativityEnabled: boolean;
  onToggleRelativity: (enabled: boolean) => void;
  onApplyPreset: (preset: 'spread' | 'clustered') => void;
  playbackStep: number | null;
  isPlaying: boolean;
  onMoveSatellite: (id: string, pos: Point2D) => void;
  onMoveReceiver: (pos: Point2D) => void;
}

export function StoryModePage({
  t,
  language,
  theme,
  activeStage,
  onSelectStage,
  onGoToLab,
  satellites2D,
  trueReceiver,
  solution2D,
  clockBiasUs,
  onChangeClockBias,
  solveClockBias,
  onTriggerFixAnimation,
  relativityEnabled,
  onToggleRelativity,
  onApplyPreset,
  playbackStep,
  isPlaying,
  onMoveSatellite,
  onMoveReceiver,
}: StoryModePageProps) {
  const scene = t.storyPage.scenes[activeStage - 1];
  const isRtl = language === 'ar';
  const PrevIcon = isRtl ? ArrowRight : ArrowLeft;
  const NextIcon = isRtl ? ArrowLeft : ArrowRight;

  const extraMeters = Math.abs(clockBiasUs) * SPEED_OF_LIGHT_M_PER_US;

  return (
    <section className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left / Main Visual Stage (7 cols) */}
        <div className="lg:col-span-7 xl:col-span-8">
          <TrilaterationCanvas2D
            t={t}
            theme={theme}
            satellites={satellites2D}
            trueReceiver={trueReceiver}
            solution={solution2D}
            solveClockBias={solveClockBias}
            relativityEnabled={relativityEnabled}
            playbackStep={playbackStep}
            onMoveSatellite={onMoveSatellite}
            onMoveReceiver={onMoveReceiver}
          />
        </div>

        {/* Right / Simple 1-Idea Story Card (5 cols) */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5 xl:col-span-4">
          <div>
            {/* Clean 4-Step Progress Bar */}
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="font-mono-tech text-xs font-semibold text-sky-700 dark:text-sky-400">
                {t.storyPage.progressLabel} {scene.stepNumber} / 4 · {scene.badge}
              </span>
              <div className="flex items-center gap-1.5">
                {([1, 2, 3, 4] as LabStage[]).map((num) => (
                  <button
                    key={num}
                    type="button"
                    aria-label={`${t.storyPage.progressLabel} ${num}`}
                    onClick={() => onSelectStage(num)}
                    className={`h-2 rounded-full transition-all ${
                      activeStage === num
                        ? 'w-7 bg-sky-600 dark:bg-sky-400'
                        : num < activeStage
                          ? 'w-2.5 bg-sky-300 dark:bg-sky-700'
                          : 'w-2.5 bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Big Friendly Story Heading & Explanation */}
            <h1 className="text-balance text-2xl font-bold leading-snug tracking-tight text-slate-900 dark:text-slate-100">
              {scene.title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {scene.kidExplanation}
            </p>

            {/* Scene-Specific Interactive Control Box (Max 1-2 Controls!) */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/70">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {scene.tryItPrompt}
              </p>

              {/* Scene 1: Drag interaction cue */}
              {activeStage === 1 && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {t.storyPage.dragHint}
                </p>
              )}

              {/* Scene 2: Simple Watch Mistake Slider */}
              {activeStage === 2 && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor="story-clock-slider"
                      className="text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      {t.storyPage.clockSliderLabel}
                    </label>
                    <span
                      dir="ltr"
                      className="font-mono-tech text-xs font-semibold text-amber-700 dark:text-amber-400"
                    >
                      {clockBiasUs === 0
                        ? '0 μs'
                        : `${clockBiasUs >= 0 ? '+' : ''}${clockBiasUs.toFixed(2)} μs (${extraMeters.toFixed(0)} m)`}
                    </span>
                  </div>
                  <input
                    id="story-clock-slider"
                    type="range"
                    min={-3.5}
                    max={3.5}
                    step={0.05}
                    value={clockBiasUs}
                    onChange={(e) => onChangeClockBias(parseFloat(e.target.value))}
                    className="lab-slider"
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {clockBiasUs === 0
                      ? t.storyPage.clockMistakeNone
                      : t.storyPage.clockMistakeHint}
                  </p>
                </div>
              )}

              {/* Scene 3: One-Click Shrink & Fix Button */}
              {activeStage === 3 && (
                <div className="mt-4 space-y-3">
                  <button
                    type="button"
                    onClick={onTriggerFixAnimation}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {isPlaying
                        ? t.storyPage.fixingLabel
                        : t.storyPage.fixButton}
                    </span>
                  </button>
                  {solveClockBias && playbackStep === null && !isPlaying && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                      ● {t.storyPage.fixedSuccess}
                    </div>
                  )}
                </div>
              )}

              {/* Scene 4: Einstein Toggle + Corner Cluster */}
              {activeStage === 4 && (
                <div className="mt-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => onToggleRelativity(!relativityEnabled)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                      relativityEnabled
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                    }`}
                  >
                    <span>{t.storyPage.einsteinToggleLabel}</span>
                    <span className="font-mono-tech">
                      {relativityEnabled
                        ? t.storyPage.einsteinOnText
                        : t.storyPage.einsteinOffText}
                    </span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onApplyPreset('spread')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-500 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-sky-400"
                    >
                      {t.storyPage.spreadButton}
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyPreset('clustered')}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-amber-400"
                    >
                      {t.storyPage.cornerButton}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Gentle Takeaway */}
            <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {scene.ahaNote}
            </p>
          </div>

          {/* Bottom Back / Next Navigation */}
          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              disabled={activeStage === 1}
              onClick={() => onSelectStage((activeStage - 1) as LabStage)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <PrevIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.storyPage.prevButton}</span>
            </button>

            {activeStage < 4 ? (
              <button
                type="button"
                onClick={() => onSelectStage((activeStage + 1) as LabStage)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <span>{t.storyPage.nextButton}</span>
                <NextIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToLab}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.storyPage.finishToLab}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
