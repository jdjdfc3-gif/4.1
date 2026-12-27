import { Newspaper, X } from 'lucide-react';
import { useState } from 'react';
import frontlineImg from '../../assets/images/news_frontline_advance_1798283654395.jpg';
import euSummitImg from '../../assets/images/news_eu_summit_1798283658000.jpg';
import chronicleImg from '../../assets/images/news_global_chronicle_1798283657885.jpg';
import type { Language } from '../../data/content';
import { formatGameDate } from '../../data/strategyData';
import type { WorldNewsCategory, WorldNewsIssue } from '../../game/worldNewsSystem';
import { playSubtleClick } from '../../utils/sound';
import { NewsIllustration } from './NewsIllustrations';

interface WorldNewsModalProps {
  open: boolean;
  issues: WorldNewsIssue[];
  language: Language;
  soundEnabled: boolean;
  onCloseAndResume: () => void;
}

const IMAGE_BY_CATEGORY: Record<WorldNewsCategory, string> = {
  frontline: frontlineImg,
  diplomacy: euSummitImg,
  economy: chronicleImg,
  upheaval: frontlineImg,
  satire: euSummitImg,
  record: chronicleImg,
};

const KICKER_COLOR: Record<WorldNewsCategory, string> = {
  frontline: 'text-[#9A3412]',
  diplomacy: 'text-[#1D4ED8]',
  economy: 'text-[#15803D]',
  upheaval: 'text-[#991B1B]',
  satire: 'text-[#78350F]',
  record: 'text-[#1E3A8A]',
};

export function WorldNewsModal({
  open,
  issues,
  language,
  soundEnabled,
  onCloseAndResume,
}: WorldNewsModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [brokenImgKey, setBrokenImgKey] = useState<string | null>(null);

  if (!open || issues.length === 0) return null;

  const uk = language === 'uk';
  const activeIssue =
    issues.find((i) => i.id === selectedId) ?? issues[0];
  const imgSrc = IMAGE_BY_CATEGORY[activeIssue.category];
  const showFallback = brokenImgKey === activeIssue.id;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f1318]/78 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={uk ? 'Світові Новини' : 'World News'}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-[980px] flex-col overflow-hidden rounded-[6px] border border-[#3a3328] bg-[#F7F3EA] text-[#1C1917] shadow-[0_28px_80px_rgba(0,0,0,0.72)]">
        {/* Broadsheet Masthead */}
        <header className="flex flex-col border-b border-[#C8BFA8] px-6 pt-5 pb-4 sm:px-8">
          <div className="flex items-center justify-between gap-4 border-b border-[#1C1917]/15 pb-2 text-[11px] font-medium tracking-[0.16em] text-[#575046] uppercase">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span>{uk ? `Випуск №${activeIssue.issueNumber}` : `Issue No. ${activeIssue.issueNumber}`}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatGameDate(activeIssue.day, language)}</span>
              <span aria-hidden="true">·</span>
              <span className="hidden sm:inline">
                {uk ? 'Світовий вісник' : 'International Edition'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onCloseAndResume();
              }}
              aria-label={uk ? 'Закрити газету' : 'Close newspaper'}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#C8BFA8] text-[#292524] transition-colors hover:bg-[#EBE5D8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-col items-center text-center">
            <div className="font-serif text-[28px] leading-none font-bold tracking-[0.06em] text-[#1C1917] sm:text-[38px]">
              DEEPLY CONCERNED
            </div>
            <p className="mt-1.5 font-serif text-xs tracking-[0.14em] text-[#575046] uppercase">
              {uk
                ? 'Світові Новини · Хроніка фронтів, дипломатії та світових рекордів'
                : 'World News · Chronicle of Frontlines, Diplomacy & Global Records'}
            </p>
          </div>
        </header>

        {/* 2-Column Broadsheet Body */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[1fr_270px]">
          {/* Lead Article */}
          <article className="px-6 py-6 sm:px-8">
            <div className={`text-xs font-semibold tracking-[0.14em] uppercase ${KICKER_COLOR[activeIssue.category]}`}>
              {activeIssue.kicker[language]}
            </div>

            <h2
              className="mt-2 font-serif text-[26px] leading-[1.18] font-bold text-[#1C1917] sm:text-[32px]"
              style={{ textWrap: 'balance' }}
            >
              {activeIssue.headline[language]}
            </h2>

            <p className="mt-2.5 max-w-[65ch] font-serif text-[16px] leading-snug text-[#44403C] italic">
              {activeIssue.subheadline[language]}
            </p>

            {/* Editorial Illustration */}
            <figure className="mt-5">
              <div className="relative aspect-[16/9] w-full overflow-hidden border border-[#C8BFA8] bg-[#EFE8D8]">
                {activeIssue.illustration ? (
                  <NewsIllustration
                    id={activeIssue.illustration}
                    title={activeIssue.caption[language]}
                  />
                ) : !showFallback ? (
                  <img
                    src={imgSrc}
                    alt={activeIssue.caption[language]}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImgKey(activeIssue.id)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#EBE5D8] to-[#D8CFC0] text-[#575046]">
                    <Newspaper className="h-10 w-10 opacity-60" />
                    <span className="font-serif text-xs tracking-wider uppercase">
                      {activeIssue.kicker[language]}
                    </span>
                  </div>
                )}
              </div>
              <figcaption className="mt-2 font-serif text-xs text-[#575046] italic">
                {activeIssue.caption[language]}
              </figcaption>
            </figure>

            {/* Body Prose with Editorial Drop Cap */}
            <div className="mt-5 max-w-[68ch] space-y-3 font-serif text-[15px] leading-[1.7] text-[#292524]">
              {activeIssue.body[language].map((para, idx) => (
                <p
                  key={idx}
                  className={
                    idx === 0
                      ? 'first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:font-serif first-letter:text-5xl first-letter:leading-none first-letter:font-bold first-letter:text-[#1C1917]'
                      : undefined
                  }
                >
                  {para}
                </p>
              ))}
            </div>
          </article>

          {/* Right Archive Rail */}
          <aside className="flex flex-col border-t border-[#C8BFA8] bg-[#EFE9DC] px-5 py-5 lg:border-t-0 lg:border-l">
            <h3 className="border-b border-[#C8BFA8] pb-2 font-sans text-[11px] font-semibold tracking-[0.16em] text-[#575046] uppercase">
              {uk ? 'Архів випусків' : 'Recent Editions'}
            </h3>
            <div className="mt-2 flex flex-col divide-y divide-[#C8BFA8]/70">
              {issues.slice(0, 12).map((item) => {
                const isSelected = item.id === activeIssue.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setSelectedId(item.id);
                    }}
                    className={`cursor-pointer py-3 text-left transition-colors ${
                      isSelected ? 'text-[#1C1917]' : 'text-[#575046] hover:text-[#1C1917]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-sans text-[10px] font-medium tracking-[0.08em] uppercase">
                      <span className={KICKER_COLOR[item.category]}>
                        {item.category === 'frontline'
                          ? uk
                            ? 'Фронт'
                            : 'Front'
                          : item.category === 'diplomacy'
                            ? uk
                              ? 'Дипл.'
                              : 'Diplo'
                            : item.category === 'economy'
                              ? uk
                                ? 'Екон.'
                                : 'Econ'
                              : item.category === 'upheaval'
                                ? uk
                                  ? 'Криза'
                                  : 'Crisis'
                                : item.category === 'satire'
                                  ? uk
                                    ? 'Саміт'
                                    : 'Summit'
                                  : uk
                                    ? 'Рекорд'
                                    : 'Record'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">№{item.issueNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatGameDate(item.day, language)}</span>
                    </div>
                    <div
                      className={`mt-1 line-clamp-2 font-serif text-[13px] leading-snug ${
                        isSelected ? 'font-bold underline decoration-[#9A3412]/50 underline-offset-2' : 'font-medium'
                      }`}
                    >
                      {item.headline[language]}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Footer Action Bar */}
        <footer className="flex items-center justify-between gap-4 border-t border-[#C8BFA8] bg-[#EFE9DC] px-6 py-3.5 sm:px-8">
          <span className="font-sans text-xs text-[#575046]">
            {uk ? 'Гру призупинено під час читання випуску' : 'Game paused while reading dispatch'}
          </span>
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onCloseAndResume();
            }}
            className="cursor-pointer whitespace-nowrap rounded-sm border border-[#1C1917] bg-[#1C1917] px-5 py-2 font-sans text-xs font-semibold tracking-[0.04em] text-[#F7F3EA] transition-colors hover:bg-[#332E2A]"
          >
            {uk ? 'Закрити та продовжити' : 'Close & Resume'}
          </button>
        </footer>
      </div>
    </div>
  );
}
