import {
  ArrowLeftRight,
  ArrowUp,
  Compass,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Satellite,
  SkipForward,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TranslationBundle } from '../i18n/translations';
import { RouteRaceCanvas, type NavState } from '../realgps/RouteRaceCanvas';
import { EULER_LEVELS, createEulerWalk } from '../realgps/engine/euler';
import {
  CITIES,
  PLACES,
  Runner,
  buildCity,
  fmtDist,
  getCityGapsWorld,
  nodeNearIn,
  setTraffic,
  stepsFor,
  type CityGraph,
  type CityKey,
} from '../realgps/engine/graph';
import {
  INITIAL_SATELLITES,
  computeGpsFix,
  type GpsFixReading,
  type SatelliteDef,
} from '../realgps/engine/satellites';
import { ThemeMode } from '../types/ui';

interface RealGpsExamplePageProps {
  t: TranslationBundle;
  theme: ThemeMode;
}

const CITY_KEYS: CityKey[] = ['cairo', 'tokyo', 'newyork', 'paris', 'sydney'];

export function RealGpsExamplePage({ t, theme }: RealGpsExamplePageProps) {
  const graphCacheRef = useRef<Partial<Record<CityKey, CityGraph>>>({});
  const getCity = useCallback((k: CityKey) => {
    if (!graphCacheRef.current[k]) {
      graphCacheRef.current[k] = buildCity(k);
    }
    return graphCacheRef.current[k]!;
  }, []);

  const [cityKey, setCityKey] = useState<CityKey>('cairo');
  const [subMode, setSubMode] = useState<'gps' | 'race'>('gps');
  const [traffic, setTrafficState] = useState(false);
  const [trafficSeed, setTrafficSeed] = useState(1);

  const graph = useMemo(() => {
    const g = getCity(cityKey);
    setTraffic(g, traffic, trafficSeed);
    return g;
  }, [cityKey, traffic, trafficSeed, getCity]);

  const placeOptions = useMemo(() => {
    return PLACES[cityKey].map((p) => ({
      name: p.n,
      node: nodeNearIn(graph, p.fx, p.fy),
    }));
  }, [cityKey, graph]);

  const [fromNode, setFromNode] = useState(() =>
    nodeNearIn(getCity('cairo'), PLACES.cairo[0].fx, PLACES.cairo[0].fy)
  );
  const [toNode, setToNode] = useState(() =>
    nodeNearIn(getCity('cairo'), PLACES.cairo[1].fx, PLACES.cairo[1].fy)
  );
  const [activeInput, setActiveInput] = useState<'from' | 'to'>('to');

  // Route race state
  const [selAlgo, setSelAlgo] = useState<'dij' | 'ast'>('ast');
  const [splitCompare, setSplitCompare] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speedVal, setSpeedVal] = useState(4);
  const [stepTick, setStepTick] = useState(0);
  const [fitTick, setFitTick] = useState(0);
  const [zoomDeltaTick, setZoomDeltaTick] = useState({ dir: 0, seq: 0 });
  const [showSatellites, setShowSatellites] = useState(true);
  const [, setUiTick] = useState(0);

  const rDRef = useRef<Runner | null>(null);
  const rARef = useRef<Runner | null>(null);
  const runningRef = useRef(false);

  // GPS Signal & Dead Zones state
  const [satDefs, setSatDefs] = useState<SatelliteDef[]>(INITIAL_SATELLITES);
  const [gpsReceiver, setGpsReceiver] = useState<{ x: number; y: number }>(() => {
    const g = getCity('cairo');
    const n = nodeNearIn(g, PLACES.cairo[3].fx, PLACES.cairo[3].fy); // Tahrir Square
    return { x: g.nx[n], y: g.ny[n] };
  });
  const [relayBoosted, setRelayBoosted] = useState(false);
  const [gpsReading, setGpsReading] = useState<GpsFixReading>(() => {
    const g = getCity('cairo');
    const n = nodeNearIn(g, PLACES.cairo[3].fx, PLACES.cairo[3].fy);
    return computeGpsFix(g, g.nx[n], g.ny[n], INITIAL_SATELLITES, 0, false);
  });

  // Static dummy Euler props required by RouteRaceCanvas interface
  const eulerLevel = EULER_LEVELS[0];
  const eulerWalk = useMemo(() => createEulerWalk(EULER_LEVELS[0]), []);

  // Navigation animation state
  const navRef = useRef<NavState>({
    on: false,
    r: null,
    t: 0,
    seg: 0,
    total: 0,
    dur: 16,
    arrived: false,
    x: 0,
    y: 0,
    head: 0,
    d: 0,
  });

  const [navUi, setNavUi] = useState({
    on: false,
    arrived: false,
    dist: '0 m',
    text: '',
    rot: 0,
    eta: '0 min',
    sub: '',
  });

  const lastUiSyncRef = useRef(0);

  const launchRace = useCallback(
    (g: CityGraph, s: number, target: number, refit = true) => {
      navRef.current.on = false;
      setNavUi((prev) => ({ ...prev, on: false }));
      rDRef.current = new Runner(g, s, target, false);
      rARef.current = new Runner(g, s, target, true);
      runningRef.current = true;
      setPaused(false);
      if (refit) setFitTick((x) => x + 1);
      setUiTick((x) => x + 1);
    },
    []
  );

  // Launch initial route race & keep GPS telemetry crisp on immediate user actions
  useEffect(() => {
    launchRace(graph, fromNode, toNode, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setGpsReading(
      computeGpsFix(graph, gpsReceiver.x, gpsReceiver.y, satDefs, 0, relayBoosted)
    );
  }, [graph, gpsReceiver.x, gpsReceiver.y, satDefs, relayBoosted]);

  const handleCityChange = (k: CityKey) => {
    setCityKey(k);
    const g = getCity(k);
    setTraffic(g, traffic, trafficSeed);
    const p0 = nodeNearIn(g, PLACES[k][0].fx, PLACES[k][0].fy);
    const p1 = nodeNearIn(g, PLACES[k][1].fx, PLACES[k][1].fy);
    const pGps = nodeNearIn(g, PLACES[k][2].fx, PLACES[k][2].fy);
    setFromNode(p0);
    setToNode(p1);
    setGpsReceiver({ x: g.nx[pGps], y: g.ny[pGps] });
    setRelayBoosted(false);
    setGpsReading(computeGpsFix(g, g.nx[pGps], g.ny[pGps], satDefs, 0, false));
    launchRace(g, p0, p1, true);
  };

  const handleStepRace = useCallback(() => {
    const rD = rDRef.current;
    const rA = rARef.current;
    if (!rD || !rA || !runningRef.current) return;
    if (!rD.done) rD.step();
    if (!rA.done) rA.step();
    const justFinished = rD.done && rA.done;
    if (justFinished) {
      runningRef.current = false;
    }
    const now = performance.now();
    if (justFinished || now - lastUiSyncRef.current > 120) {
      lastUiSyncRef.current = now;
      setUiTick((x) => x + 1);
    }
  }, []);

  const handleSelectPlace = useCallback(
    (which: 'from' | 'to', node: number) => {
      if (which === 'from') {
        if (node === toNode) return;
        setFromNode(node);
        launchRace(graph, node, toNode, false);
      } else {
        if (node === fromNode) return;
        setToNode(node);
        launchRace(graph, fromNode, node, false);
      }
    },
    [fromNode, toNode, graph, launchRace]
  );

  const handleMapNodeClick = useCallback(
    (node: number) => {
      handleSelectPlace(activeInput, node);
      if (activeInput === 'from') setActiveInput('to');
    },
    [activeInput, handleSelectPlace]
  );

  const handleSwapPoints = () => {
    const nf = toNode;
    const nt = fromNode;
    setFromNode(nf);
    setToNode(nt);
    launchRace(graph, nf, nt, false);
  };

  const handleToggleTraffic = () => {
    const next = !traffic;
    const nextSeed = next ? trafficSeed + 1 : trafficSeed;
    setTrafficState(next);
    if (next) setTrafficSeed(nextSeed);
    setTraffic(graph, next, nextSeed);
    launchRace(graph, fromNode, toNode, false);
  };

  const handleStartNav = () => {
    const r = selAlgo === 'dij' ? rDRef.current : rARef.current;
    if (!r || !r.found) return;
    stepsFor(graph, r);
    const total = r.cost;
    const dur = Math.max(10, Math.min(24, r.km * 2.1));
    navRef.current = {
      on: true,
      r,
      t: 0,
      seg: 0,
      total,
      dur,
      arrived: false,
      x: graph.nx[r.path[0]],
      y: graph.ny[r.path[0]],
      head: r.angs?.[0] ?? 0,
      d: 0,
    };
    setSplitCompare(false);
    setNavUi((prev) => ({ ...prev, on: true, arrived: false }));
  };

  const handleExitNav = useCallback(() => {
    navRef.current.on = false;
    setNavUi((prev) => ({ ...prev, on: false }));
    setFitTick((x) => x + 1);
  }, []);

  const handleNavTick = useCallback(
    (dt: number) => {
      const nav = navRef.current;
      const r = nav.r;
      if (!nav.on || !r || !r.cumC || !r.cumD || !r.angs || !r.steps) return;
      const c = r.cumC;
      const wasArrived = nav.arrived;
      if (!nav.arrived) {
        nav.t += (dt / nav.dur) * nav.total;
        if (nav.t >= nav.total) {
          nav.t = nav.total;
          nav.arrived = true;
        }
      }
      while (nav.seg < c.length - 2 && c[nav.seg + 1] <= nav.t) nav.seg++;
      const i = nav.seg;
      const span = c[i + 1] - c[i];
      const f = span > 0 ? Math.max(0, Math.min(1, (nav.t - c[i]) / span)) : 1;
      const a = r.path[i];
      const b = r.path[i + 1];
      nav.x = graph.nx[a] + (graph.nx[b] - graph.nx[a]) * f;
      nav.y = graph.ny[a] + (graph.ny[b] - graph.ny[a]) * f;
      nav.head = r.angs[i];
      nav.d = r.cumD[i] + (r.cumD[i + 1] - r.cumD[i]) * f;
      const steps = r.steps;
      let s = 0;
      while (s + 1 < steps.length - 1 && steps[s + 1].d0 <= nav.d + 1e-9) s++;
      const next = steps[s + 1] || steps[steps.length - 1];
      const remMin = Math.max(0, nav.total - nav.t);
      const remKm = Math.max(0, r.cumD[r.cumD.length - 1] - nav.d);
      const arr = new Date(Date.now() + remMin * 60000);
      const justArrived = !wasArrived && nav.arrived;
      const now = performance.now();
      if (justArrived || now - lastUiSyncRef.current > 150) {
        lastUiSyncRef.current = now;
        setNavUi({
          on: true,
          arrived: nav.arrived,
          dist: nav.arrived ? t.realGpsPage.arrivedTitle : fmtDist(Math.max(0.01, next.d0 - nav.d)),
          text: nav.arrived ? t.realGpsPage.arrivedDesc : next.text,
          rot: next.arrive ? 0 : next.rot,
          eta: `${Math.ceil(remMin)} min`,
          sub: `${remKm.toFixed(1)} km · ${arr.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
        });
      }
    },
    [graph, t.realGpsPage.arrivedDesc, t.realGpsPage.arrivedTitle]
  );

  const handleToggleSatellite = (id: string) => {
    setSatDefs((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleTeleportGps = (target: 'open' | 'gap') => {
    if (target === 'gap') {
      const gaps = getCityGapsWorld(graph);
      if (gaps.length > 0) {
        setGpsReceiver({ x: gaps[0].wx, y: gaps[0].wy });
      }
    } else {
      const openN = nodeNearIn(graph, 0.14, 0.22);
      setGpsReceiver({ x: graph.nx[openN], y: graph.ny[openN] });
    }
  };

  const activeRunner = selAlgo === 'dij' ? rDRef.current : rARef.current;
  const routeSteps = useMemo(() => {
    if (!activeRunner || !activeRunner.found) return [];
    return stepsFor(graph, activeRunner);
  }, [graph, activeRunner, activeRunner?.found, activeRunner?.path.length]);

  const fixColorClass =
    gpsReading.fixQuality === '3D-LOCK'
      ? 'text-emerald-700 dark:text-emerald-400'
      : gpsReading.fixQuality === 'SIGNAL-GAP'
        ? 'text-amber-700 dark:text-amber-400'
        : 'text-rose-700 dark:text-rose-400';

  return (
    <section className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Page Header + Activity Mode Switcher */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.realGpsPage.title}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {t.realGpsPage.subtitle}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              handleExitNav();
              setSubMode('gps');
            }}
            className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subMode === 'gps'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.realGpsPage.modeGps}
          </button>
          <button
            type="button"
            onClick={() => setSubMode('race')}
            className={`shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              subMode === 'race'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {t.realGpsPage.modeRoute}
          </button>
        </div>
      </div>

      {/* 2-Zone Interactive City Map & Controls */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
        {/* Map Canvas Container */}
        <div className="xl:col-span-8">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
            {/* Map Sub-header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.realGpsPage.cities[cityKey]}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  · {subMode === 'gps' ? t.realGpsPage.mapHintGps : t.realGpsPage.mapHintRoute}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomDeltaTick((prev) => ({ dir: 1, seq: prev.seq + 1 }))}
                  title={t.realGpsPage.zoomIn}
                  aria-label={t.realGpsPage.zoomIn}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomDeltaTick((prev) => ({ dir: -1, seq: prev.seq + 1 }))}
                  title={t.realGpsPage.zoomOut}
                  aria-label={t.realGpsPage.zoomOut}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setFitTick((x) => x + 1)}
                  title={t.realGpsPage.fitMap}
                  aria-label={t.realGpsPage.fitMap}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.realGpsPage.fitMap}</span>
                </button>
              </div>
            </div>

            {/* Scoped Canvas Viewport (always LTR for map geometry) */}
            <div
              dir="ltr"
              className="real-gps-scope relative h-[520px] w-full overflow-hidden lg:h-[600px]"
            >
              <RouteRaceCanvas
                gameState="playing"
                mode={subMode}
                graph={graph}
                theme={theme}
                selAlgo={selAlgo}
                splitCompare={splitCompare}
                traffic={traffic}
                fromNode={fromNode}
                toNode={toNode}
                rD={rDRef.current}
                rA={rARef.current}
                running={runningRef.current}
                paused={paused}
                speedVal={speedVal}
                stepTick={stepTick}
                fitTick={fitTick}
                zoomDeltaTick={zoomDeltaTick}
                nav={navRef.current}
                showSatellites={showSatellites}
                satDefs={satDefs}
                gpsReceiver={gpsReceiver}
                relayBoosted={relayBoosted}
                eulerLevel={eulerLevel}
                eulerWalk={eulerWalk}
                onStepRace={handleStepRace}
                onMapNodeClick={handleMapNodeClick}
                onGpsMoveReceiver={(wx, wy) => setGpsReceiver({ x: wx, y: wy })}
                onGpsReadingUpdate={setGpsReading}
                onEulerNodeClick={() => {}}
                onNavTick={handleNavTick}
              />

              {/* Turn-by-turn active navigation top banner */}
              {navUi.on && (
                <div className="pointer-events-none absolute inset-x-4 top-3 flex justify-center">
                  <div className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-emerald-700 px-4 py-2.5 text-white shadow-lg">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15">
                      <ArrowUp
                        className="h-5 w-5 transition-transform"
                        style={{ transform: `rotate(${navUi.rot}deg)` }}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-tech text-xs font-semibold text-emerald-100">
                        {navUi.dist}
                      </div>
                      <div className="truncate text-sm font-semibold">{navUi.text}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Turn-by-turn active navigation bottom bar */}
              {navUi.on && (
                <div className="pointer-events-none absolute inset-x-4 bottom-3 flex justify-center">
                  <div className="pointer-events-auto flex items-center gap-4 rounded-xl border border-slate-200 bg-white/95 px-4 py-2 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100">
                    <div>
                      <div className="font-mono-tech text-sm font-bold text-emerald-700 dark:text-emerald-400">
                        {navUi.eta}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{navUi.sub}</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleExitNav}
                      className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.realGpsPage.exitNavBtn}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              {t.realGpsPage.attribution} · {CITIES[cityKey].note}
            </div>
          </div>
        </div>

        {/* Right Control Deck */}
        <aside className="space-y-4 xl:sticky xl:top-20 xl:col-span-4">
          {/* City Picker */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.realGpsPage.cityLabel}
            </h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-3">
              {CITY_KEYS.map((k) => {
                const active = k === cityKey;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleCityChange(k)}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    {t.realGpsPage.cities[k]}
                  </button>
                );
              })}
            </div>
          </div>

          {subMode === 'gps' ? (
            <>
              {/* Live Fix Telemetry */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.realGpsPage.gpsStatusTitle}
                </h2>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.fixQualityLabel}
                    </div>
                    <div className={`mt-0.5 font-mono-tech text-xs font-bold ${fixColorClass}`}>
                      {gpsReading.fixQuality}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.lockedSatsLabel}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-sm font-bold text-slate-900 dark:text-slate-100">
                      {gpsReading.lockedCount} / 4
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.accuracyLabel}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-sm font-bold text-slate-900 dark:text-slate-100">
                      ±{gpsReading.accuracyMeters} m
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {gpsReading.explanation}
                </p>
              </div>

              {/* Satellite Toggles */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.realGpsPage.satellitesTitle}
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  {satDefs.map((s) => {
                    const liveSat = gpsReading.satellites.find((ls) => ls.id === s.id);
                    const statusLabel = !s.enabled
                      ? t.realGpsPage.satOff
                      : liveSat?.blockedByGap
                        ? t.realGpsPage.satBlocked
                        : t.realGpsPage.satLocked;

                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleToggleSatellite(s.id)}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          s.enabled
                            ? liveSat?.blockedByGap
                              ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200'
                              : 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-700/60 dark:bg-sky-950/40 dark:text-sky-200'
                            : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 font-semibold">
                          <Satellite className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="font-mono-tech">{s.id}</span>
                        </span>
                        <span className="text-[11px] font-medium">{statusLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Signal Gap Teleport & Relay Booster */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {t.realGpsPage.teleportTitle}
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTeleportGps('open')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {t.realGpsPage.openSkyBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTeleportGps('gap')}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/70"
                  >
                    {t.realGpsPage.signalGapBtn}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setRelayBoosted((prev) => !prev)}
                  className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                    relayBoosted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-sky-600 text-white hover:bg-sky-700'
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {relayBoosted ? t.realGpsPage.relayOnBtn : t.realGpsPage.relayOffBtn}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Origin / Destination Controls */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                      <label htmlFor="realgps-from">{t.realGpsPage.fromLabel}</label>
                      <button
                        type="button"
                        onClick={() => setActiveInput('from')}
                        className={`text-[11px] font-semibold ${
                          activeInput === 'from'
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {t.realGpsPage.clickTargetHint} {t.realGpsPage.fromLabel}
                      </button>
                    </div>
                    <select
                      id="realgps-from"
                      value={fromNode}
                      onChange={(e) => handleSelectPlace('from', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {placeOptions.map((po) => (
                        <option key={`from-${po.name}`} value={po.node}>
                          {po.name}
                        </option>
                      ))}
                      {!placeOptions.some((po) => po.node === fromNode) && (
                        <option value={fromNode}>Map Pin (#{fromNode})</option>
                      )}
                    </select>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSwapPoints}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                      <span>{t.realGpsPage.swapBtn}</span>
                    </button>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
                      <label htmlFor="realgps-to">{t.realGpsPage.toLabel}</label>
                      <button
                        type="button"
                        onClick={() => setActiveInput('to')}
                        className={`text-[11px] font-semibold ${
                          activeInput === 'to'
                            ? 'text-sky-700 dark:text-sky-400'
                            : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        {t.realGpsPage.clickTargetHint} {t.realGpsPage.toLabel}
                      </button>
                    </div>
                    <select
                      id="realgps-to"
                      value={toNode}
                      onChange={(e) => handleSelectPlace('to', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {placeOptions.map((po) => (
                        <option key={`to-${po.name}`} value={po.node}>
                          {po.name}
                        </option>
                      ))}
                      {!placeOptions.some((po) => po.node === toNode) && (
                        <option value={toNode}>Map Pin (#{toNode})</option>
                      )}
                    </select>
                  </div>
                </div>
              </div>

              {/* Algorithm + Traffic + Playback */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.realGpsPage.algoLabel}
                  </span>
                  <div className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setSelAlgo('ast');
                        setSplitCompare(false);
                      }}
                      className={`rounded px-2.5 py-1 text-xs font-semibold ${
                        selAlgo === 'ast' && !splitCompare
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      A*
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelAlgo('dij');
                        setSplitCompare(false);
                      }}
                      className={`rounded px-2.5 py-1 text-xs font-semibold ${
                        selAlgo === 'dij' && !splitCompare
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Dijkstra
                    </button>
                  </div>
                </div>

                <div className="mb-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSplitCompare((prev) => !prev)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      splitCompare
                        ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {t.realGpsPage.splitCompare}
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleTraffic}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      traffic
                        ? 'border-amber-500 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {t.realGpsPage.trafficLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSatellites((prev) => !prev)}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                      showSatellites
                        ? 'border-sky-600 bg-sky-50 text-sky-800 dark:border-sky-500 dark:bg-sky-950/60 dark:text-sky-300'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {t.realGpsPage.satOverlayLabel}
                  </button>
                </div>

                {/* Playback Controls */}
                <div className="mb-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {paused ? (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{paused ? t.realGpsPage.playBtn : t.realGpsPage.pauseBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaused(true);
                      setStepTick((s) => s + 1);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.realGpsPage.stepBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSpeedVal(4);
                      launchRace(graph, fromNode, toNode, false);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.realGpsPage.replayBtn}</span>
                  </button>
                </div>

                {/* Route Summary Metrics */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.distanceLabel}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-xs font-bold text-slate-900 dark:text-slate-100">
                      {activeRunner?.found ? fmtDist(activeRunner.km) : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.etaLabel}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-xs font-bold text-slate-900 dark:text-slate-100">
                      {activeRunner?.found ? `${Math.round(activeRunner.cost)} min` : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {t.realGpsPage.searchedLabel}
                    </div>
                    <div className="mt-0.5 font-mono-tech text-xs font-bold text-slate-900 dark:text-slate-100">
                      {activeRunner ? activeRunner.expanded.toLocaleString() : '—'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!activeRunner?.found}
                  onClick={handleStartNav}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.realGpsPage.startNavBtn}</span>
                </button>
              </div>

              {/* Turn-by-turn Steps List */}
              {routeSteps.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t.realGpsPage.directionsTitle}
                  </h2>
                  <ul className="max-h-56 space-y-1.5 overflow-y-auto pe-1 text-xs">
                    {routeSteps.map((st, idx) => (
                      <li
                        key={`${st.i0}-${idx}`}
                        className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-2 dark:bg-slate-800/60"
                      >
                        <span className="flex items-start gap-2 text-slate-800 dark:text-slate-200">
                          {st.arrive ? (
                            <MapPin
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowUp
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400"
                              style={{ transform: `rotate(${st.rot}deg)` }}
                              aria-hidden="true"
                            />
                          )}
                          <span>{st.text}</span>
                        </span>
                        {!st.arrive && (
                          <span className="font-mono-tech shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                            {fmtDist(st.km)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
