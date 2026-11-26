import React, { useEffect, useRef, useState } from 'react';
import {
  GPSSolution2D,
  Point2D,
  Satellite2D,
} from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';
import { ThemeMode } from '../types/ui';

interface TrilaterationCanvas2DProps {
  t: TranslationBundle;
  theme: ThemeMode;
  satellites: Satellite2D[];
  trueReceiver: Point2D;
  solution: GPSSolution2D;
  solveClockBias: boolean;
  relativityEnabled: boolean;
  playbackStep: number | null;
  onMoveSatellite: (id: string, pos: Point2D) => void;
  onMoveReceiver: (pos: Point2D) => void;
}

const WORLD_HALF_EXTENT_M = 4800; // -4800 m to +4800 m visible area

export function TrilaterationCanvas2D({
  t,
  theme,
  satellites,
  trueReceiver,
  solution,
  solveClockBias,
  relativityEnabled,
  playbackStep,
  onMoveSatellite,
  onMoveReceiver,
}: TrilaterationCanvas2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [draggingTarget, setDraggingTarget] = useState<
    { type: 'receiver' } | { type: 'sat'; id: string } | null
  >(null);
  const [hoverTarget, setHoverTarget] = useState<string | null>(null);

  // Convert between world coordinates (meters, Y up) and canvas pixel coordinates
  const getTransform = (width: number, height: number) => {
    const scale = Math.min(width, height) / (WORLD_HALF_EXTENT_M * 2);
    const cx = width / 2;
    const cy = height / 2;
    return {
      scale,
      toCanvas: (wx: number, wy: number) => ({
        px: cx + wx * scale,
        py: cy - wy * scale,
      }),
      toWorld: (px: number, py: number) => ({
        x: Math.max(
          -WORLD_HALF_EXTENT_M + 200,
          Math.min(WORLD_HALF_EXTENT_M - 200, (px - cx) / scale)
        ),
        y: Math.max(
          -WORLD_HALF_EXTENT_M + 200,
          Math.min(WORLD_HALF_EXTENT_M - 200, (cy - py) / scale)
        ),
      }),
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const isDark = theme === 'dark';

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(360, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Laboratory Grid Background (Light / Dark calibrated)
      ctx.fillStyle = isDark ? '#0B1220' : '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      const { scale, toCanvas } = getTransform(width, height);

      // Minor grid every 500m, Major grid every 1000m
      for (let m = -5000; m <= 5000; m += 500) {
        const isMajor = m % 1000 === 0;
        const isAxis = m === 0;
        const pV = toCanvas(m, 0);
        const pH = toCanvas(0, m);

        ctx.strokeStyle = isDark
          ? isAxis
            ? '#475569'
            : isMajor
              ? '#1E293B'
              : '#141E30'
          : isAxis
            ? '#CBD5E1'
            : isMajor
              ? '#E2E8F0'
              : '#F1F5F9';
        ctx.lineWidth = isAxis ? 1.5 : 1;

        ctx.beginPath();
        ctx.moveTo(pV.px, 0);
        ctx.lineTo(pV.px, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, pH.py);
        ctx.lineTo(width, pH.py);
        ctx.stroke();

        if (isMajor && m !== 0 && Math.abs(m) <= 4000) {
          ctx.fillStyle = isDark ? '#64748B' : '#94A3B8';
          ctx.font = '500 10px "IBM Plex Mono", monospace';
          ctx.fillText(`${m / 1000}km`, pV.px + 4, height / 2 - 4);
        }
      }

      // Determine active Gauss-Newton step preview
      const iterList = solution.iterations;
      const activeIterIdx =
        playbackStep !== null && iterList.length > 0
          ? Math.min(playbackStep, iterList.length - 1)
          : Math.max(0, iterList.length - 1);
      const previewIter = iterList[activeIterIdx];
      const previewEstPos =
        playbackStep !== null && previewIter
          ? { x: previewIter.x, y: previewIter.y }
          : solution.estimatedPos;
      const previewBiasMeters =
        playbackStep !== null && previewIter
          ? previewIter.biasMeters
          : solution.estimatedClockBiasUs * 299.792458;

      // 2. Draw Satellite Range Circles
      for (const m of solution.measurements) {
        const satPx = toCanvas(m.x, m.y);

        // 2a. True geometric range (subtle dashed reference)
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = isDark
          ? 'rgba(148, 163, 184, 0.35)'
          : 'rgba(148, 163, 184, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(satPx.px, satPx.py, m.trueRangeM * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 2b. Raw measured biased pseudorange (dotted when clock error != 0)
        if (Math.abs(m.measuredRangeM - m.trueRangeM) > 15) {
          ctx.save();
          ctx.setLineDash([2, 4]);
          ctx.strokeStyle = `${m.color}70`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(satPx.px, satPx.py, m.measuredRangeM * scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 2c. Active Solver Circle (shrunk/expanded by solved clock bias at current step k)
        const activeRadiusM = solveClockBias
          ? Math.max(20, m.measuredRangeM - previewBiasMeters)
          : m.measuredRangeM;

        ctx.save();
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(satPx.px, satPx.py, activeRadiusM * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isDark ? `${m.color}12` : `${m.color}08`;
        ctx.fill();
        ctx.restore();

        // 2d. Line of sight vector from satellite to receiver
        const estPx = toCanvas(previewEstPos.x, previewEstPos.y);
        ctx.save();
        ctx.strokeStyle = `${m.color}50`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(satPx.px, satPx.py);
        ctx.lineTo(estPx.px, estPx.py);
        ctx.stroke();
        ctx.restore();

        // 2e. Error Gap Residual Segment
        const distToEst = Math.hypot(previewEstPos.x - m.x, previewEstPos.y - m.y);
        const gapM = Math.abs(distToEst - activeRadiusM);
        if (gapM > 12 && distToEst > 1) {
          const ux = (previewEstPos.x - m.x) / distToEst;
          const uy = (previewEstPos.y - m.y) / distToEst;
          const ringPoint = toCanvas(
            m.x + ux * activeRadiusM,
            m.y + uy * activeRadiusM
          );
          ctx.save();
          ctx.strokeStyle = isDark ? '#F87171' : '#DC2626';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(estPx.px, estPx.py);
          ctx.lineTo(ringPoint.px, ringPoint.py);
          ctx.stroke();

          ctx.fillStyle = isDark ? '#F87171' : '#DC2626';
          ctx.beginPath();
          ctx.arc(ringPoint.px, ringPoint.py, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3. Draw GDOP Uncertainty Ellipse around solved position
      if (solution.activeSatellites.length >= 3 && relativityEnabled) {
        const estPx = toCanvas(previewEstPos.x, previewEstPos.y);
        const rxPx = Math.max(8, solution.gdop.ellipseRxM * scale);
        const ryPx = Math.max(8, solution.gdop.ellipseRyM * scale);
        const isHighGdop = solution.gdop.gdop > 5;

        ctx.save();
        ctx.translate(estPx.px, estPx.py);
        ctx.rotate(-solution.gdop.ellipseAngleRad);
        ctx.fillStyle = isHighGdop
          ? 'rgba(245, 158, 11, 0.18)'
          : 'rgba(14, 165, 233, 0.14)';
        ctx.strokeStyle = isHighGdop
          ? isDark
            ? '#FBBF24'
            : '#D97706'
          : isDark
            ? '#38BDF8'
            : '#0284C7';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, rxPx, ryPx, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Draw Gauss-Newton Convergence Trail
      if (iterList.length > 1) {
        ctx.save();
        ctx.strokeStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        for (let i = 0; i <= activeIterIdx; i++) {
          const p = toCanvas(iterList[i].x, iterList[i].y);
          if (i === 0) ctx.moveTo(p.px, p.py);
          else ctx.lineTo(p.px, p.py);
        }
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i <= activeIterIdx; i++) {
          const p = toCanvas(iterList[i].x, iterList[i].y);
          ctx.save();
          ctx.fillStyle =
            i === activeIterIdx
              ? isDark
                ? '#38BDF8'
                : '#0284C7'
              : isDark
                ? '#94A3B8'
                : '#64748B';
          ctx.beginPath();
          ctx.arc(p.px, p.py, i === activeIterIdx ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          if (i === 0 || i === activeIterIdx) {
            ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
            ctx.font = '600 10px "IBM Plex Mono", monospace';
            ctx.fillText(`k${i}`, p.px + 6, p.py - 5);
          }
          ctx.restore();
        }
      }

      // 5. Draw True Receiver Marker ("YOU")
      const truePx = toCanvas(trueReceiver.x, trueReceiver.y);
      ctx.save();
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.strokeStyle = isDark ? '#0B1220' : '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(truePx.px, truePx.py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(truePx.px - 13, truePx.py);
      ctx.lineTo(truePx.px + 13, truePx.py);
      ctx.moveTo(truePx.px, truePx.py - 13);
      ctx.lineTo(truePx.px, truePx.py + 13);
      ctx.stroke();

      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(t.canvas2d.youLabel, truePx.px + 12, truePx.py - 8);
      ctx.restore();

      // 6. Draw Solved / Estimated GPS Position Marker
      const estPx = toCanvas(previewEstPos.x, previewEstPos.y);
      const estOffsetPx = Math.hypot(estPx.px - truePx.px, estPx.py - truePx.py);
      if (estOffsetPx > 3 || playbackStep !== null) {
        ctx.save();
        ctx.strokeStyle = isDark ? '#F87171' : '#DC2626';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(truePx.px, truePx.py);
        ctx.lineTo(estPx.px, estPx.py);
        ctx.stroke();

        ctx.fillStyle =
          !relativityEnabled || !solveClockBias
            ? isDark
              ? '#F87171'
              : '#DC2626'
            : isDark
              ? '#38BDF8'
              : '#0284C7';
        ctx.strokeStyle = isDark ? '#0B1220' : '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(estPx.px, estPx.py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle =
          !relativityEnabled || !solveClockBias
            ? isDark
              ? '#FCA5A5'
              : '#B91C1C'
            : isDark
              ? '#7DD3FC'
              : '#0369A1';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(t.canvas2d.estLabel, estPx.px + 11, estPx.py + 14);
        ctx.restore();
      }

      // 7. Draw Satellites
      for (const sat of satellites) {
        const satPx = toCanvas(sat.x, sat.y);
        const isHovered = hoverTarget === sat.id;

        ctx.save();
        ctx.globalAlpha = sat.enabled ? 1 : 0.35;

        ctx.strokeStyle = isHovered
          ? isDark
            ? '#F8FAFC'
            : '#0F172A'
          : sat.color;
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.fillStyle = isDark ? '#0F172A' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(satPx.px, satPx.py, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = sat.color;
        ctx.fillRect(satPx.px - 10, satPx.py - 2.5, 20, 5);
        ctx.fillStyle = isDark ? '#E2E8F0' : '#0F172A';
        ctx.fillRect(satPx.px - 4, satPx.py - 5, 8, 10);

        ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillText(sat.label, satPx.px + 18, satPx.py + 4);
        ctx.restore();
      }

      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    theme,
    satellites,
    trueReceiver,
    solution,
    solveClockBias,
    relativityEnabled,
    playbackStep,
    hoverTarget,
    t,
  ]);

  const getPointerWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const { toCanvas, toWorld } = getTransform(rect.width, rect.height);
    return { px, py, toCanvas, toWorld };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const info = getPointerWorld(e);
    if (!info) return;
    const { px, py, toCanvas } = info;

    for (const sat of satellites) {
      const sp = toCanvas(sat.x, sat.y);
      if (Math.hypot(px - sp.px, py - sp.py) <= 22) {
        setDraggingTarget({ type: 'sat', id: sat.id });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    const rp = toCanvas(trueReceiver.x, trueReceiver.y);
    if (Math.hypot(px - rp.px, py - rp.py) <= 22) {
      setDraggingTarget({ type: 'receiver' });
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const info = getPointerWorld(e);
    if (!info) return;
    const { px, py, toCanvas, toWorld } = info;

    if (draggingTarget) {
      const w = toWorld(px, py);
      if (draggingTarget.type === 'receiver') {
        onMoveReceiver(w);
      } else {
        onMoveSatellite(draggingTarget.id, w);
      }
      return;
    }

    let found: string | null = null;
    for (const sat of satellites) {
      const sp = toCanvas(sat.x, sat.y);
      if (Math.hypot(px - sp.px, py - sp.py) <= 22) {
        found = sat.id;
        break;
      }
    }
    if (!found) {
      const rp = toCanvas(trueReceiver.x, trueReceiver.y);
      if (Math.hypot(px - rp.px, py - rp.py) <= 22) {
        found = 'receiver';
      }
    }
    if (found !== hoverTarget) {
      setHoverTarget(found);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (draggingTarget) {
      setDraggingTarget(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  };

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {t.canvas2d.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.canvas2d.subtitle}
          </p>
        </div>
        <span className="font-mono-tech text-xs font-medium text-slate-600 dark:text-slate-400">
          {t.canvas2d.dragHint}
        </span>
      </div>

      {/* Warning banner when clock gap or relativity drift is active */}
      {(!solveClockBias || !relativityEnabled) && (
        <div
          className={`border-b px-4 py-2 text-xs font-semibold ${
            !relativityEnabled
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-200'
              : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/50 dark:text-amber-200'
          }`}
        >
          {!relativityEnabled
            ? `✖ ${t.canvas2d.driftBanner}`
            : `▲ ${t.canvas2d.errorGapBanner}`}
        </div>
      )}

      {/* Interactive 2D Canvas */}
      <div
        ref={containerRef}
        dir="ltr"
        className="relative h-[470px] w-full select-none bg-white dark:bg-[#0B1220] lg:h-[540px]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`h-full w-full touch-none ${
            draggingTarget
              ? 'cursor-grabbing'
              : hoverTarget
                ? 'cursor-grab'
                : 'cursor-crosshair'
          }`}
        />
      </div>

      {/* Clean Legend Footer */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-slate-400 dark:border-slate-500" />
          <span>{t.canvas2d.legendTrue}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dotted border-sky-500 dark:border-sky-400" />
          <span>{t.canvas2d.legendMeasured}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-sky-600 dark:bg-sky-400" />
          <span>{t.canvas2d.legendCorrected}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-rose-600 dark:bg-rose-400" />
          <span>{t.canvas2d.legendErrorGap}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border border-dashed border-sky-600 bg-sky-600/15 dark:border-sky-400 dark:bg-sky-400/20" />
          <span>{t.canvas2d.legendGdopEllipse}</span>
        </div>
      </div>
    </div>
  );
}
