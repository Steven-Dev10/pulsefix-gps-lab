import { TranslationBundle } from '../i18n/translations';

interface PhysicsExplainerSectionProps {
  t: TranslationBundle;
}

export function PhysicsExplainerSection({ t }: PhysicsExplainerSectionProps) {
  return (
    <section
      id="physics-breakdown"
      className="border-t border-slate-200 bg-white py-12 dark:border-slate-800 dark:bg-slate-950"
    >
      <div className="mx-auto max-w-[1440px] px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.physicsSection.heading}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {t.physicsSection.subheading}
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {t.physicsSection.cards.map((card) => (
            <article
              key={card.index}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono-tech font-semibold text-sky-700 dark:text-sky-400">
                    {card.index}.
                  </span>
                  <span dir="ltr" className="font-mono-tech text-slate-500 dark:text-slate-400">
                    {card.metric}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.body}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
