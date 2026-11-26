import { Languages } from 'lucide-react';
import { Language, TranslationBundle } from '../i18n/translations';

export type AppPage = 'story' | 'lab' | 'realGps' | 'math';

interface HeaderProps {
  t: TranslationBundle;
  language: Language;
  activePage: AppPage;
  onSelectPage: (page: AppPage) => void;
  onToggleLanguage: () => void;
}

export function Header({
  t,
  language,
  activePage,
  onSelectPage,
  onToggleLanguage,
}: HeaderProps) {
  const navItems: Array<{ id: AppPage; label: string }> = [
    { id: 'story', label: t.pages.story },
    { id: 'lab', label: t.pages.lab },
    { id: 'realGps', label: t.pages.realGps },
    { id: 'math', label: t.pages.math },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 py-3.5 sm:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectPage('story')}
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100"
        >
          {t.brandName}
        </button>

        {/* Zone 2: Clean 4-Page Navigation */}
        <nav
          aria-label="Primary Pages"
          className="flex items-center gap-4 overflow-x-auto text-sm font-medium sm:gap-7"
        >
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                  isActive
                    ? 'border-sky-600 font-semibold text-sky-700 dark:border-sky-400 dark:text-sky-400'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Bilingual switcher) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onToggleLanguage}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-800"
          >
            <Languages className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
            <span>{language === 'en' ? 'العربية' : 'English'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
