/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Moon, RotateCcw, Sun } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AppPage, Header } from './components/Header';
import { JudgeMathPage } from './components/JudgeMathPage';
import { LabPlaygroundPage } from './components/LabPlaygroundPage';
import { RealGpsExamplePage } from './components/RealGpsExamplePage';
import { StoryModePage } from './components/StoryModePage';
import { LabStage, ThemeMode } from './types/ui';
import {
  Point2D,
  Satellite2D,
  Satellite3D,
  solveGPS2D,
  solveGPS3D,
} from './engine/gpsMath';
import { Language, translations } from './i18n/translations';

const INITIAL_SATS_2D_SPREAD: Satellite2D[] = [
  { id: 'SAT-01', label: 'SAT-01', x: -3100, y: 2700, enabled: true, color: '#0284C7' },
  { id: 'SAT-02', label: 'SAT-02', x: 3200, y: 2300, enabled: true, color: '#0D9488' },
  { id: 'SAT-03', label: 'SAT-03', x: -450, y: -3300, enabled: true, color: '#D97706' },
  { id: 'SAT-04', label: 'SAT-04', x: 3100, y: -2600, enabled: false, color: '#7C3AED' },
];

const CLUSTERED_SATS_2D: Satellite2D[] = [
  { id: 'SAT-01', label: 'SAT-01', x: 2400, y: 3100, enabled: true, color: '#0284C7' },
  { id: 'SAT-02', label: 'SAT-02', x: 3100, y: 2600, enabled: true, color: '#0D9488' },
  { id: 'SAT-03', label: 'SAT-03', x: 3500, y: 3400, enabled: true, color: '#D97706' },
  { id: 'SAT-04', label: 'SAT-04', x: 2700, y: 2200, enabled: true, color: '#7C3AED' },
];

const INITIAL_SATS_3D_SPREAD: Satellite3D[] = [
  { id: 'PRN-07', label: 'PRN-07', azimuthDeg: 35, elevationDeg: 40, orbitPlaneIndex: 0, orbitPhaseRad: 0.4, enabled: true, color: '#0284C7' },
  { id: 'PRN-12', label: 'PRN-12', azimuthDeg: 145, elevationDeg: 52, orbitPlaneIndex: 1, orbitPhaseRad: 1.7, enabled: true, color: '#0D9488' },
  { id: 'PRN-19', label: 'PRN-19', azimuthDeg: 255, elevationDeg: 38, orbitPlaneIndex: 2, orbitPhaseRad: 3.1, enabled: true, color: '#D97706' },
  { id: 'PRN-24', label: 'PRN-24', azimuthDeg: 325, elevationDeg: 70, orbitPlaneIndex: 3, orbitPhaseRad: 4.8, enabled: true, color: '#7C3AED' },
];

const CLUSTERED_SATS_3D: Satellite3D[] = [
  { id: 'PRN-07', label: 'PRN-07', azimuthDeg: 35, elevationDeg: 45, orbitPlaneIndex: 0, orbitPhaseRad: 0.4, enabled: true, color: '#0284C7' },
  { id: 'PRN-12', label: 'PRN-12', azimuthDeg: 48, elevationDeg: 52, orbitPlaneIndex: 1, orbitPhaseRad: 0.6, enabled: true, color: '#0D9488' },
  { id: 'PRN-19', label: 'PRN-19', azimuthDeg: 62, elevationDeg: 40, orbitPlaneIndex: 2, orbitPhaseRad: 0.8, enabled: true, color: '#D97706' },
  { id: 'PRN-24', label: 'PRN-24', azimuthDeg: 55, elevationDeg: 60, orbitPlaneIndex: 3, orbitPhaseRad: 1.0, enabled: true, color: '#7C3AED' },
];

const INITIAL_RECEIVER: Point2D = { x: 180, y: -120 };
const RECEIVER_LAT_DEG = 30.0444;
const RECEIVER_LON_DEG = 31.2357;

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('pulsefix-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [activePage, setActivePage] = useState<AppPage>('story');
  const [activeStage, setActiveStage] = useState<LabStage>(1);
  const [labDimension, setLabDimension] = useState<'2d' | '3d'>('2d');

  const [satellites2D, setSatellites2D] = useState<Satellite2D[]>(INITIAL_SATS_2D_SPREAD);
  const [satellites3D, setSatellites3D] = useState<Satellite3D[]>(INITIAL_SATS_3D_SPREAD);
  const [trueReceiver, setTrueReceiver] = useState<Point2D>(INITIAL_RECEIVER);

  const [clockBiasUs, setClockBiasUs] = useState<number>(0);
  const [solveClockBias, setSolveClockBias] = useState<boolean>(false);
  const [noiseSigmaM, setNoiseSigmaM] = useState<number>(0);
  const [relativityEnabled, setRelativityEnabled] = useState<boolean>(true);
  const [relativityDays, setRelativityDays] = useState<number>(1.0);

  const [playbackStep, setPlaybackStep] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const t = translations[language];

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('pulsefix-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const syncedSatellites3D = useMemo(() => {
    return satellites3D.map((s3, idx) => ({
      ...s3,
      enabled: satellites2D[idx]?.enabled ?? s3.enabled,
    }));
  }, [satellites3D, satellites2D]);

  const solution2D = useMemo(() => {
    return solveGPS2D({
      satellites: satellites2D,
      trueReceiver,
      clockBiasUs,
      solveClockBias,
      relativityEnabled,
      relativityDays,
      noiseSigmaM,
    });
  }, [
    satellites2D,
    trueReceiver,
    clockBiasUs,
    solveClockBias,
    relativityEnabled,
    relativityDays,
    noiseSigmaM,
  ]);

  const solution3D = useMemo(() => {
    return solveGPS3D(
      syncedSatellites3D,
      RECEIVER_LAT_DEG,
      RECEIVER_LON_DEG,
      clockBiasUs,
      relativityEnabled,
      relativityDays
    );
  }, [syncedSatellites3D, clockBiasUs, relativityEnabled, relativityDays]);

  useEffect(() => {
    if (!isPlaying) return;
    const maxIdx = Math.max(0, solution2D.iterations.length - 1);
    const id = window.setInterval(() => {
      setPlaybackStep((prev) => {
        const next = prev === null ? 0 : prev + 1;
        if (next >= maxIdx) {
          setIsPlaying(false);
          return null;
        }
        return next;
      });
    }, 360);
    return () => window.clearInterval(id);
  }, [isPlaying, solution2D.iterations.length]);

  const handleSelectStage = (stage: LabStage) => {
    setActiveStage(stage);
    setIsPlaying(false);
    setPlaybackStep(null);

    if (stage === 1) {
      setSatellites2D(INITIAL_SATS_2D_SPREAD);
      setSatellites3D(INITIAL_SATS_3D_SPREAD);
      setTrueReceiver(INITIAL_RECEIVER);
      setClockBiasUs(0);
      setSolveClockBias(false);
      setNoiseSigmaM(0);
      setRelativityEnabled(true);
    } else if (stage === 2) {
      setSatellites2D(INITIAL_SATS_2D_SPREAD);
      setSatellites3D(INITIAL_SATS_3D_SPREAD);
      setTrueReceiver(INITIAL_RECEIVER);
      setClockBiasUs(1.65);
      setSolveClockBias(false);
      setNoiseSigmaM(0);
      setRelativityEnabled(true);
    } else if (stage === 3) {
      setSatellites2D(
        INITIAL_SATS_2D_SPREAD.map((s, idx) => ({ ...s, enabled: idx < 3 }))
      );
      setSatellites3D(INITIAL_SATS_3D_SPREAD.map((s) => ({ ...s, enabled: true })));
      setClockBiasUs(1.65);
      setSolveClockBias(true);
      setNoiseSigmaM(0);
      setRelativityEnabled(true);
      setPlaybackStep(0);
    } else if (stage === 4) {
      setSatellites2D(
        INITIAL_SATS_2D_SPREAD.map((s) => ({ ...s, enabled: true }))
      );
      setSatellites3D(INITIAL_SATS_3D_SPREAD.map((s) => ({ ...s, enabled: true })));
      setClockBiasUs(1.5);
      setSolveClockBias(true);
      setNoiseSigmaM(12);
      setRelativityEnabled(true);
      setRelativityDays(1.0);
    }
  };

  const handleTriggerFixAnimation = () => {
    setSolveClockBias(true);
    setPlaybackStep(0);
    setIsPlaying(true);
  };

  const handleResetAll = () => {
    handleSelectStage(activePage === 'story' ? 1 : 2);
  };

  const handleMoveSatellite = (id: string, pos: Point2D) => {
    setPlaybackStep(null);
    setIsPlaying(false);
    setSatellites2D((prev) =>
      prev.map((s) => (s.id === id ? { ...s, x: pos.x, y: pos.y } : s))
    );
  };

  const handleToggleSatellite = (id: string) => {
    setPlaybackStep(null);
    setIsPlaying(false);
    setSatellites2D((prev) => {
      const enabledCount = prev.filter((s) => s.enabled).length;
      return prev.map((s) => {
        if (s.id !== id) return s;
        if (s.enabled && enabledCount <= 2) return s;
        return { ...s, enabled: !s.enabled };
      });
    });
  };

  const handleApplyPreset = (preset: 'spread' | 'clustered') => {
    setPlaybackStep(null);
    setIsPlaying(false);
    if (preset === 'spread') {
      setSatellites2D(
        INITIAL_SATS_2D_SPREAD.map((s) => ({ ...s, enabled: true }))
      );
      setSatellites3D(INITIAL_SATS_3D_SPREAD);
    } else {
      setSatellites2D(CLUSTERED_SATS_2D);
      setSatellites3D(CLUSTERED_SATS_3D);
      if (noiseSigmaM < 10) setNoiseSigmaM(12);
    }
  };

  return (
    <div
      id="top"
      className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A] dark:bg-[#090D16] dark:text-slate-100"
    >
      <Header
        t={t}
        language={language}
        activePage={activePage}
        onSelectPage={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onToggleLanguage={() => setLanguage((l) => (l === 'en' ? 'ar' : 'en'))}
      />

      {/* Quiet Single-Line Utility Strip: Dark/Light + Reset */}
      <div className="border-b border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto flex max-w-[1440px] items-center justify-end gap-2.5 px-6 py-2">
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                <span>{t.themeLight}</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                <span>{t.themeDark}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.resetLab}</span>
          </button>
        </div>
      </div>

      {/* Focused 1-Page-at-a-Time Viewport */}
      <main className="flex-1">
        {activePage === 'story' && (
          <StoryModePage
            t={t}
            language={language}
            theme={theme}
            activeStage={activeStage}
            onSelectStage={handleSelectStage}
            onGoToLab={() => {
              setActivePage('lab');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            satellites2D={satellites2D}
            trueReceiver={trueReceiver}
            solution2D={solution2D}
            clockBiasUs={clockBiasUs}
            onChangeClockBias={(val) => {
              setPlaybackStep(null);
              setIsPlaying(false);
              setClockBiasUs(val);
            }}
            solveClockBias={solveClockBias}
            onTriggerFixAnimation={handleTriggerFixAnimation}
            relativityEnabled={relativityEnabled}
            onToggleRelativity={(enabled) => setRelativityEnabled(enabled)}
            onApplyPreset={handleApplyPreset}
            playbackStep={playbackStep}
            isPlaying={isPlaying}
            onMoveSatellite={handleMoveSatellite}
            onMoveReceiver={(pos) => {
              setPlaybackStep(null);
              setIsPlaying(false);
              setTrueReceiver(pos);
            }}
          />
        )}

        {activePage === 'lab' && (
          <LabPlaygroundPage
            t={t}
            theme={theme}
            labDimension={labDimension}
            onChangeDimension={setLabDimension}
            satellites2D={satellites2D}
            trueReceiver={trueReceiver}
            solution2D={solution2D}
            solution3D={solution3D}
            receiverLatDeg={RECEIVER_LAT_DEG}
            receiverLonDeg={RECEIVER_LON_DEG}
            clockBiasUs={clockBiasUs}
            onChangeClockBias={(val) => {
              setPlaybackStep(null);
              setIsPlaying(false);
              setClockBiasUs(val);
            }}
            solveClockBias={solveClockBias}
            onToggleSolveClockBias={(solve) => {
              setPlaybackStep(null);
              setIsPlaying(false);
              setSolveClockBias(solve);
            }}
            onToggleSatellite={handleToggleSatellite}
            onApplyPreset={handleApplyPreset}
            noiseSigmaM={noiseSigmaM}
            onChangeNoiseSigma={(val) => setNoiseSigmaM(val)}
            relativityEnabled={relativityEnabled}
            onToggleRelativity={(enabled) => setRelativityEnabled(enabled)}
            relativityDays={relativityDays}
            onChangeRelativityDays={(days) => setRelativityDays(days)}
            playbackStep={playbackStep}
            isPlaying={isPlaying}
            onTogglePlay={() => {
              if (isPlaying) {
                setIsPlaying(false);
              } else {
                setPlaybackStep(0);
                setIsPlaying(true);
              }
            }}
            onStepForward={() => {
              setIsPlaying(false);
              const maxIdx = Math.max(0, solution2D.iterations.length - 1);
              setPlaybackStep((prev) => {
                if (prev === null) return 0;
                return Math.min(maxIdx, prev + 1);
              });
            }}
            onResetPlayback={() => {
              setIsPlaying(false);
              setPlaybackStep(null);
            }}
            onMoveSatellite={handleMoveSatellite}
            onMoveReceiver={(pos) => {
              setPlaybackStep(null);
              setIsPlaying(false);
              setTrueReceiver(pos);
            }}
          />
        )}

        {activePage === 'realGps' && (
          <RealGpsExamplePage t={t} theme={theme} />
        )}

        {activePage === 'math' && (
          <JudgeMathPage
            t={t}
            solution={solution2D}
            playbackStep={playbackStep}
            onSelectStep={(step) => {
              setIsPlaying(false);
              setPlaybackStep(step);
              setActivePage('lab');
              setLabDimension('2d');
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 px-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center">
          <span>{t.footer.note}</span>
          <span dir="ltr" className="font-mono-tech">
            {t.footer.constants}
          </span>
        </div>
      </footer>
    </div>
  );
}
