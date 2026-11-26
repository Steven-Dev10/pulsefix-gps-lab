import {
  GPSSolution2D,
  GPSSolution3D,
  Point2D,
  Satellite2D,
} from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';
import { ControlDeck } from './ControlDeck';
import { SatelliteOrbit3D } from './SatelliteOrbit3D';
import { ThemeMode } from '../types/ui';
import { TrilaterationCanvas2D } from './TrilaterationCanvas2D';

interface LabPlaygroundPageProps {
  t: TranslationBundle;
  theme: ThemeMode;
  labDimension: '2d' | '3d';
  onChangeDimension: (dim: '2d' | '3d') => void;
  satellites2D: Satellite2D[];
  trueReceiver: Point2D;
  solution2D: GPSSolution2D;
  solution3D: GPSSolution3D;
  receiverLatDeg: number;
  receiverLonDeg: number;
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
  onMoveSatellite: (id: string, pos: Point2D) => void;
  onMoveReceiver: (pos: Point2D) => void;
}

export function LabPlaygroundPage({
  t,
  theme,
  labDimension,
  onChangeDimension,
  satellites2D,
  trueReceiver,
  solution2D,
  solution3D,
  receiverLatDeg,
  receiverLonDeg,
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
  onMoveSatellite,
  onMoveReceiver,
}: LabPlaygroundPageProps) {
  return (
    <section className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Focused Lab Header + 2D/3D Toggle */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.labPage.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {t.labPage.subtitle}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onChangeDimension('2d')}
            className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              labDimension === '2d'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.labPage.mode2d}
          </button>
          <button
            type="button"
            onClick={() => onChangeDimension('3d')}
            className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              labDimension === '3d'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.labPage.mode3d}
          </button>
        </div>
      </div>

      {/* Uncrowded 2-Zone Sandbox */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          {labDimension === '2d' ? (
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
          ) : (
            <SatelliteOrbit3D
              t={t}
              solution3D={solution3D}
              receiverLatDeg={receiverLatDeg}
              receiverLonDeg={receiverLonDeg}
              relativityEnabled={relativityEnabled}
            />
          )}
        </div>

        <div className="xl:sticky xl:top-20 xl:col-span-4">
          <ControlDeck
            t={t}
            viewMode={labDimension}
            solution2D={solution2D}
            solution3D={solution3D}
            satellites2D={satellites2D}
            clockBiasUs={clockBiasUs}
            onChangeClockBias={onChangeClockBias}
            solveClockBias={solveClockBias}
            onToggleSolveClockBias={onToggleSolveClockBias}
            onToggleSatellite={onToggleSatellite}
            onApplyPreset={onApplyPreset}
            noiseSigmaM={noiseSigmaM}
            onChangeNoiseSigma={onChangeNoiseSigma}
            relativityEnabled={relativityEnabled}
            onToggleRelativity={onToggleRelativity}
            relativityDays={relativityDays}
            onChangeRelativityDays={onChangeRelativityDays}
            playbackStep={playbackStep}
            isPlaying={isPlaying}
            onTogglePlay={onTogglePlay}
            onStepForward={onStepForward}
            onResetPlayback={onResetPlayback}
          />
        </div>
      </div>
    </section>
  );
}
