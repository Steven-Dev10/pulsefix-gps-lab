import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import {
  GPSSolution2D,
  GPSSolution3D,
  Satellite2D,
  SPEED_OF_LIGHT_M_PER_US,
} from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';
import { ViewMode } from '../types/ui';

interface ControlDeckProps {
  t: TranslationBundle;
  viewMode: ViewMode;
  solution2D: GPSSolution2D;
  solution3D: GPSSolution3D;
  satellites2D: Satellite2D[];
  clockBiasUs: number;
  onChangeClockBias: (val: number) => void;
  solveClockBias: boolean;
  onToggleSolveClockBias: (solve: boolean) => void;
  onToggleSatellite: (id: string) => void;
  onApplyPreset: (preset: 'spread' | 'clustered') => void;
  noiseSigmaM: number;
  onChangeNoiseSigma: (val: number) => void;
  relativityEnabled: boolean;
  onToggleRelativity: (enabled: boolean) => void;
  relativityDays: number;
  onChangeRelativityDays: (days: number) => void;
  playbackStep: number | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onResetPlayback: () => void;
}

export function ControlDeck({
  t,
  viewMode,
  solution2D,
  solution3D,
  satellites2D,
  clockBiasUs,
  onChangeClockBias,
  solveClockBias,
  onToggleSolveClockBias,
  onToggleSatellite,
  onApplyPreset,
  noiseSigmaM,
  onChangeNoiseSigma,
  relativityEnabled,
  onToggleRelativity,
  relativityDays,
  onChangeRelativityDays,
  playbackStep,
  isPlaying,
  onTogglePlay,
  onStepForward,
  onResetPlayback,
}: ControlDeckProps) {
  const activeCount = satellites2D.filter((s) => s.enabled).length;
  const activeErrorM =
    viewMode === '3d' ? solution3D.positionErrorM : solution2D.positionErrorM;
  const activeGdop = viewMode === '3d' ? solution3D.gdop : solution2D.gdop.gdop;
  const activeSolvedBias =
    viewMode === '3d'
      ? solution3D.estimatedClockBiasUs
      : solution2D.estimatedClockBiasUs;

  const isUnderdetermined =
    viewMode === '3d' ? solution3D.underdetermined : solution2D.underdetermined;
  const isConverged =
    viewMode === '3d' ? solution3D.converged : solution2D.converged;

  let statusText = t.telemetry.statusConverged;
  let statusClass = 'text-emerald-700 dark:text-emerald-400';
  if (!relativityEnabled) {
    statusText = t.telemetry.statusRelativityDrift;
    statusClass = 'text-rose-700 dark:text-rose-400';
  } else if (isUnderdetermined || !solveClockBias) {
    statusText = !solveClockBias
      ? t.telemetry.statusErrorGap
      : t.telemetry.statusUnderdetermined;
    statusClass = 'text-amber-700 dark:text-amber-400';
  } else if (!isConverged) {
    statusText = t.telemetry.statusErrorGap;
    statusClass = 'text-amber-700 dark:text-amber-400';
  }

  const rawClockDistM = Math.abs(clockBiasUs) * SPEED_OF_LIGHT_M_PER_US;
  const gdopRatingLabel = t.telemetry.gdopRatings[solution2D.gdop.rating];
  const gdopColor =
    solution2D.gdop.rating === 'critical' || solution2D.gdop.rating === 'poor'
      ? 'text-rose-700 dark:text-rose-400'
      : solution2D.gdop.rating === 'moderate'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-emerald-700 dark:text-emerald-400';

  const formatDistance = (meters: number) => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(2)} ${t.canvas2d.kmUnit}`;
    }
    return `${meters.toFixed(1)} ${t.canvas2d.metersUnit}`;
  };

  return (
    <aside className="flex flex-col gap-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      {/* Live Precision Telemetry Readout Grid */}
      <div className="grid grid-cols-2 gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.telemetry.posError}
          </div>
          <div
            dir="ltr"
            className={`font-mono-tech mt-1 text-xl font-semibold ${
              activeErrorM > 50
                ? 'text-rose-700 dark:text-rose-400'
                : activeErrorM > 5
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatDistance(activeErrorM)}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.telemetry.clockRecovered}
          </div>
          <div
            dir="ltr"
            className="font-mono-tech mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100"
          >
            {solveClockBias && !isUnderdetermined
              ? `${activeSolvedBias >= 0 ? '+' : ''}${activeSolvedBias.toFixed(2)} ${t.canvas2d.usUnit}`
              : '—'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.telemetry.gdopLabel}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              dir="ltr"
              className="font-mono-tech text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {activeGdop.toFixed(2)}
            </span>
            <span className={`text-xs font-semibold ${gdopColor}`}>
              {gdopRatingLabel}
            </span>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.telemetry.solverState}
          </div>
          <div className={`mt-1.5 text-sm font-semibold ${statusClass}`}>
            {statusText}
          </div>
        </div>
      </div>

      {/* Section 1: Phone Quartz Clock & Gauss-Newton Mode */}
      <div className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.controls.sectionClock}
          </h3>
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label
              htmlFor="clock-bias-slider"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.controls.clockBiasLabel}
            </label>
            <span
              dir="ltr"
              className="font-mono-tech text-xs font-semibold text-sky-700 dark:text-sky-400"
            >
              {clockBiasUs >= 0 ? '+' : ''}
              {clockBiasUs.toFixed(2)} μs · {rawClockDistM.toFixed(0)} m
            </span>
          </div>
          <input
            id="clock-bias-slider"
            type="range"
            min={-5}
            max={5}
            step={0.05}
            value={clockBiasUs}
            onChange={(e) => onChangeClockBias(parseFloat(e.target.value))}
            className="lab-slider"
          />
          <div className="mt-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>{t.controls.clockOffsetHint}</span>
            <span dir="ltr" className="font-mono-tech">
              1 μs ≈ 300 m
            </span>
          </div>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.controls.clockSolverLabel}
          </div>
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => onToggleSolveClockBias(false)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                !solveClockBias
                  ? 'bg-white text-amber-800 shadow-xs dark:bg-slate-800 dark:text-amber-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {t.controls.naiveMode}
            </button>
            <button
              type="button"
              onClick={() => onToggleSolveClockBias(true)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                solveClockBias
                  ? 'bg-white text-sky-800 shadow-xs dark:bg-slate-800 dark:text-sky-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {t.controls.gaussNewtonMode}
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: Satellite Count & Sky Geometry (GDOP) */}
      <div className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.controls.sectionSatellites}
          </h3>
          <span dir="ltr" className="font-mono-tech text-xs text-slate-500 dark:text-slate-400">
            {activeCount}/4
          </span>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.controls.activeSatsLabel}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {satellites2D.map((sat) => (
              <button
                key={sat.id}
                type="button"
                onClick={() => onToggleSatellite(sat.id)}
                className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-semibold transition-colors ${
                  sat.enabled
                    ? 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-600'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: sat.enabled ? sat.color : '#64748B' }}
                />
                <span dir="ltr" className="font-mono-tech">
                  {sat.id.replace('SAT-', 'S')}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {viewMode === '3d' ? t.controls.satCountHint3D : t.controls.satCountHint2D}
          </p>
        </div>

        <div>
          <div className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            {t.controls.geometryPresetLabel}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onApplyPreset('spread')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-sky-500 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:bg-sky-950/60"
            >
              {t.controls.presetSpread}
            </button>
            <button
              type="button"
              onClick={() => onApplyPreset('clustered')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-amber-500 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-amber-400 dark:hover:bg-amber-950/60"
            >
              {t.controls.presetClustered}
            </button>
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <label
              htmlFor="noise-slider"
              className="text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {t.controls.noiseLabel}
            </label>
            <span dir="ltr" className="font-mono-tech text-xs text-slate-600 dark:text-slate-300">
              ±{noiseSigmaM.toFixed(0)} m
            </span>
          </div>
          <input
            id="noise-slider"
            type="range"
            min={0}
            max={40}
            step={2}
            value={noiseSigmaM}
            onChange={(e) => onChangeNoiseSigma(parseFloat(e.target.value))}
            className="lab-slider"
          />
        </div>
      </div>

      {/* Section 3: Einstein Relativity Toggle */}
      <div className="space-y-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.controls.sectionRelativity}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onToggleRelativity(!relativityEnabled)}
          className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
            relativityEnabled
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200 dark:hover:bg-emerald-950/80'
              : 'border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200 dark:hover:bg-rose-950/80'
          }`}
        >
          <span>{t.controls.relativityToggleLabel}</span>
          <span className="font-mono-tech shrink-0">
            {relativityEnabled ? t.controls.relativityOn : t.controls.relativityOff}
          </span>
        </button>

        {!relativityEnabled && (
          <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900/70 dark:bg-rose-950/40">
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <label
                htmlFor="relativity-days-slider"
                className="text-xs font-medium text-rose-900 dark:text-rose-200"
              >
                {t.controls.relativityDaysLabel}
              </label>
              <span
                dir="ltr"
                className="font-mono-tech text-xs font-semibold text-rose-800 dark:text-rose-300"
              >
                {relativityDays.toFixed(1)} d · {(solution2D.relativityDriftMeters / 1000).toFixed(2)} km
              </span>
            </div>
            <input
              id="relativity-days-slider"
              type="range"
              min={0.1}
              max={3.0}
              step={0.1}
              value={relativityDays}
              onChange={(e) => onChangeRelativityDays(parseFloat(e.target.value))}
              className="lab-slider"
            />
            <div className="mt-1 flex justify-between text-[11px] text-rose-800 dark:text-rose-300">
              <span>{t.controls.relativityImpact}</span>
              <span dir="ltr" className="font-mono-tech">
                +38.5 μs/d ≈ 11.54 km/d
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Section 4: Gauss-Newton Convergence Playback */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t.controls.playbackTitle}
          </h3>
          <span dir="ltr" className="font-mono-tech text-xs text-slate-500 dark:text-slate-400">
            {t.controls.iterPrefix}{' '}
            {playbackStep !== null
              ? playbackStep
              : Math.max(0, solution2D.iterations.length - 1)}
            /{Math.max(0, solution2D.iterations.length - 1)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-600 bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:border-sky-500 dark:bg-sky-600 dark:hover:bg-sky-500"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.controls.pausePlayback}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.controls.playConvergence}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStepForward}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.controls.stepForward}</span>
          </button>

          <button
            type="button"
            onClick={onResetPlayback}
            title={t.controls.resetSteps}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
