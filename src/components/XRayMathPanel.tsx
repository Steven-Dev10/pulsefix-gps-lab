import { CheckCircle2, Play } from 'lucide-react';
import { useState } from 'react';
import {
  GPSSolution2D,
  runSolverSelfTest,
  SolverVerificationReport,
} from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';

interface XRayMathPanelProps {
  t: TranslationBundle;
  solution: GPSSolution2D;
  playbackStep: number | null;
  onSelectStep: (step: number) => void;
}

export function XRayMathPanel({
  t,
  solution,
  playbackStep,
  onSelectStep,
}: XRayMathPanelProps) {
  const [verification, setVerification] =
    useState<SolverVerificationReport | null>(null);

  const handleRunVerify = () => {
    const report = runSolverSelfTest();
    console.info('[PulseFix] solveGPS() Verification Report:', report);
    setVerification(report);
  };

  // Build SVG convergence curve points
  const iters = solution.iterations;
  const svgW = 420;
  const svgH = 150;
  const padL = 42;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxRes = Math.max(
    10,
    ...iters.map((it) => it.residualNormM)
  );

  const pointsStr = iters
    .map((it, idx) => {
      const x =
        iters.length > 1
          ? padL + (idx / (iters.length - 1)) * plotW
          : padL + plotW / 2;
      const y = padT + (1 - it.residualNormM / maxRes) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const activeIdx =
    playbackStep !== null
      ? Math.min(playbackStep, Math.max(0, iters.length - 1))
      : Math.max(0, iters.length - 1);

  return (
    <section
      id="xray-math"
      className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.xray.title}
          </h3>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {t.xray.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRunVerify}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-sky-500 hover:bg-sky-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-sky-400 dark:hover:bg-sky-950/60"
        >
          <Play className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
          <span>{t.xray.verifyButton}</span>
        </button>
      </div>

      {/* Console Self-Test Verification Banner */}
      {verification && (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800 dark:bg-emerald-950/40 md:grid-cols-2">
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="text-xs">
              <div className="font-semibold text-emerald-950 dark:text-emerald-200">
                {t.xray.verify2dLabel} —{' '}
                {verification.test2D.passed
                  ? t.xray.verifyPass
                  : t.xray.verifyFail}
              </div>
              <div dir="ltr" className="font-mono-tech mt-1 text-emerald-900 dark:text-emerald-300">
                posErr = {verification.test2D.positionErrorM.toFixed(6)} m · biasErr ={' '}
                {verification.test2D.biasErrorUs.toFixed(6)} μs ({verification.test2D.iterations} iters)
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <div className="text-xs">
              <div className="font-semibold text-emerald-950 dark:text-emerald-200">
                {t.xray.verify3dLabel} —{' '}
                {verification.test3D.passed
                  ? t.xray.verifyPass
                  : t.xray.verifyFail}
              </div>
              <div dir="ltr" className="font-mono-tech mt-1 text-emerald-900 dark:text-emerald-300">
                posErr = {verification.test3D.positionErrorM.toFixed(6)} m · biasErr ={' '}
                {verification.test3D.biasErrorUs.toFixed(6)} μs · GDOP ={' '}
                {verification.test3D.gdop.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Governing Equations + Residual SVG Chart */}
        <div className="space-y-5 lg:col-span-5">
          <div>
            <h4 className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.xray.equationsTitle}
            </h4>
            <div className="space-y-2.5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div
                  dir="ltr"
                  className="font-mono-tech text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  ρᵢ = √((x − xᵢ)² + (y − yᵢ)²) + c · Δt
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {t.xray.eqPseudorangeDesc}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div
                  dir="ltr"
                  className="font-mono-tech text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  Δu = −(JᵀJ)⁻¹ Jᵀr, &nbsp; u = [x, y, c·Δt]ᵀ
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {t.xray.eqUpdateDesc}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div
                  dir="ltr"
                  className="font-mono-tech text-xs font-semibold text-slate-900 dark:text-slate-100"
                >
                  GDOP = √tr((HᵀH)⁻¹) = {solution.gdop.gdop.toFixed(3)}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {t.xray.eqGdopDesc}
                </p>
              </div>
            </div>
          </div>

          {/* Convergence SVG Chart */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.xray.chartTitle}
              </span>
              <span dir="ltr" className="font-mono-tech text-[11px] text-slate-500 dark:text-slate-400">
                max {maxRes.toFixed(1)} m
              </span>
            </div>

            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="h-36 w-full overflow-visible"
              role="img"
              aria-label={t.xray.chartTitle}
            >
              {/* Baseline axes */}
              <line
                x1={padL}
                y1={padT}
                x2={padL}
                y2={padT + plotH}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <line
                x1={padL}
                y1={padT + plotH}
                x2={padL + plotW}
                y2={padT + plotH}
                className="stroke-slate-300 dark:stroke-slate-700"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={padT + 8}
                textAnchor="end"
                className="fill-slate-400 text-[10px] dark:fill-slate-500"
                style={{ fontFamily: 'IBM Plex Mono, monospace' }}
              >
                {maxRes.toFixed(0)}
              </text>
              <text
                x={padL - 6}
                y={padT + plotH}
                textAnchor="end"
                className="fill-slate-400 text-[10px] dark:fill-slate-500"
                style={{ fontFamily: 'IBM Plex Mono, monospace' }}
              >
                0
              </text>

              {iters.length > 1 && (
                <polyline
                  fill="none"
                  className="stroke-sky-600 dark:stroke-sky-400"
                  strokeWidth="2"
                  points={pointsStr}
                />
              )}

              {iters.map((it, idx) => {
                const cx =
                  iters.length > 1
                    ? padL + (idx / (iters.length - 1)) * plotW
                    : padL + plotW / 2;
                const cy = padT + (1 - it.residualNormM / maxRes) * plotH;
                const isSelected = idx === activeIdx;
                return (
                  <g key={it.step}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 5 : 3}
                      className={
                        isSelected
                          ? 'fill-slate-900 dark:fill-white'
                          : 'fill-sky-600 dark:fill-sky-400'
                      }
                    />
                    <text
                      x={cx}
                      y={padT + plotH + 14}
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px] dark:fill-slate-400"
                      style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                    >
                      k{it.step}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right Column: Live Gauss-Newton Iteration Trace Table */}
        <div className="lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t.xray.iterationsTitle}
            </h4>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {t.xray.clickRowHint}
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table dir="ltr" className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">{t.xray.colStep}</th>
                  <th className="px-3 py-2.5 font-semibold">{t.xray.colX}</th>
                  <th className="px-3 py-2.5 font-semibold">{t.xray.colY}</th>
                  <th className="px-3 py-2.5 font-semibold">{t.xray.colBias}</th>
                  <th className="px-3 py-2.5 font-semibold">{t.xray.colResidual}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {iters.map((it, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <tr
                      key={it.step}
                      onClick={() => onSelectStep(it.step)}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-sky-50 font-semibold text-sky-950 dark:bg-sky-950/60 dark:text-sky-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <td className="font-mono-tech px-3 py-2">k = {it.step}</td>
                      <td className="font-mono-tech px-3 py-2">{it.x.toFixed(3)}</td>
                      <td className="font-mono-tech px-3 py-2">{it.y.toFixed(3)}</td>
                      <td className="font-mono-tech px-3 py-2">
                        {it.clockBiasUs >= 0 ? '+' : ''}
                        {it.clockBiasUs.toFixed(4)}
                      </td>
                      <td className="font-mono-tech px-3 py-2">
                        {it.residualNormM.toFixed(4)} m
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
