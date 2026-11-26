import { GPSSolution2D } from '../engine/gpsMath';
import { TranslationBundle } from '../i18n/translations';
import { PhysicsExplainerSection } from './PhysicsExplainerSection';
import { XRayMathPanel } from './XRayMathPanel';

interface JudgeMathPageProps {
  t: TranslationBundle;
  solution: GPSSolution2D;
  playbackStep: number | null;
  onSelectStep: (step: number) => void;
}

export function JudgeMathPage({
  t,
  solution,
  playbackStep,
  onSelectStep,
}: JudgeMathPageProps) {
  return (
    <div>
      <section className="mx-auto max-w-[1440px] px-6 py-6">
        <div className="mb-5">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.mathPage.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.mathPage.subtitle}
          </p>
        </div>

        <XRayMathPanel
          t={t}
          solution={solution}
          playbackStep={playbackStep}
          onSelectStep={onSelectStep}
        />
      </section>

      <PhysicsExplainerSection t={t} />
    </div>
  );
}
