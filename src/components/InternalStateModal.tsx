import { AlertTriangle, Coins, Footprints, Landmark, RefreshCw, ShieldAlert, TrendingDown, Wrench, X } from 'lucide-react';
import { CountryFlag } from './CountryFlag';
import type { Language } from '../data/content';
import { POLICIES_BY_IDEOLOGY } from '../data/ideologiesData';
import { getEconomyBreakdown, IDEOLOGY_LABELS, type CountryEconomyState } from '../data/strategyData';
import type { CountryData } from '../map/provinceGenerator';
import { playSubtleClick } from '../utils/sound';

interface InternalStateModalProps {
  country: CountryData;
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onClose: () => void;
  onOpenPolicies: () => void;
  onOpenCountrySelect: () => void;
}

const OUTLINE = '0 1.5px 0 #11161e, 0 -1px 0 #11161e, 1px 0 0 #11161e, -1px 0 0 #11161e';

export function InternalStateModal({
  country,
  economy,
  language,
  soundEnabled,
  onClose,
  onOpenPolicies,
  onOpenCountrySelect,
}: InternalStateModalProps) {
  const uk = language === 'uk';
  const breakdown = getEconomyBreakdown(economy);
  const { trustMods } = breakdown;
  const trust = trustMods.trust;
  const unrest = trustMods.unrest;
  const ideoLabel = IDEOLOGY_LABELS[economy.ideology];

  const barColor =
    trust >= 65
      ? 'from-[#3fb950] to-[#238636]'
      : trust >= 35
        ? 'from-[#e3b341] to-[#b08800]'
        : 'from-[#f85149] to-[#b62324]';

  const statusLabel =
    trust >= 65
      ? uk
        ? 'Стабільна підтримка'
        : 'Stable Support'
      : trust >= 35
        ? uk
          ? 'Зростаюче невдоволення'
          : 'Rising Unrest'
        : uk
          ? 'КРИТИЧНИЙ РИЗИК СЕПАРАТИЗМУ'
          : 'CRITICAL SEPARATISM RISK';

  const statusTone =
    trust >= 65
      ? 'text-[#8ef096] border-[#4f9f5b] bg-[#243d29]'
      : trust >= 35
        ? 'text-[#ffe170] border-[#b69738] bg-[#42381c]'
        : 'text-[#ff9c9c] border-[#e05656] bg-[#4f2020]';

  const allPolicies = POLICIES_BY_IDEOLOGY[economy.ideology] ?? [];
  const enactedPolicies = allPolicies.filter((p) => economy.activePolicies.includes(p.id));

  const totalSpeedPenalty = Math.min(
    0,
    trustMods.trustSpeedPenaltyPct + (economy.armySpeedPct ?? 0)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[540px] overflow-hidden rounded-[22px] border-[3px] border-[#161c24] bg-gradient-to-b from-[#5d6878] to-[#3f4754] shadow-[0_24px_60px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.3)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#161c24] bg-gradient-to-b from-[#7a8699] to-[#576172] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <CountryFlag
              code={country.meta.code}
              fallbackColor={country.meta.color}
              isFreeState={country.meta.isFreeState}
              separatistFlag={country.meta.separatistFlag}
              formableFlag={country.meta.formableFlag}
              className="h-9 w-14 rounded-[6px]"
            />
            <div className="min-w-0">
              <h2
                className="truncate font-display text-[22px] leading-tight font-bold text-white"
                style={{ textShadow: OUTLINE }}
              >
                {country.meta[language]}
              </h2>
              <p className="text-[11.5px] font-bold tracking-wide text-[#ffe170]">
                {uk ? 'Внутрішній стан держави' : 'Internal State'} · {ideoLabel[language]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onClose();
            }}
            aria-label={uk ? 'Закрити' : 'Close'}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-[#161c24] bg-[#404854] text-white/90 hover:bg-[#4e5766]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="max-h-[75vh] space-y-4 overflow-y-auto p-5">
          {/* Public Trust & Unrest */}
          <div className="rounded-[16px] border-2 border-[#161c24] bg-[#303742]/95 p-4 shadow-inner">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {trust < 35 ? (
                  <ShieldAlert className="h-5 w-5 text-[#ff7b7b]" />
                ) : (
                  <Landmark className="h-5 w-5 text-[#ffe170]" />
                )}
                <span className="font-display text-[17px] font-bold text-white">
                  {uk ? 'Довіра власного народу' : 'Public Trust'}
                </span>
              </div>
              <span className="font-mono text-[20px] font-extrabold text-white tabular-nums">
                {trust}%
              </span>
            </div>

            <div className="mt-2.5 h-4 w-full overflow-hidden rounded-full border-2 border-[#141a22] bg-[#1e242c]">
              <div
                className={`h-full bg-gradient-to-r transition-all duration-300 ${barColor}`}
                style={{ width: `${trust}%` }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold">
              <span className="text-white/80">
                {uk ? 'Незадоволеність' : 'Unrest'}:{' '}
                <span className={unrest >= 65 ? 'text-[#ff8f8f]' : unrest >= 35 ? 'text-[#ffe170]' : 'text-[#8ef096]'}>
                  {unrest}%
                </span>
              </span>
              <span className={`rounded-[7px] border px-2 py-0.5 text-[10.5px] ${statusTone}`}>
                {statusLabel}
              </span>
            </div>

            {trust <= 25 && (
              <div className="mt-2.5 flex items-start gap-2 rounded-[10px] border border-[#ff7575]/80 bg-[#542020]/90 px-3 py-2 text-[11.5px] font-semibold text-[#ffd1d1]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8282]" />
                <span>
                  {uk
                    ? 'Невдоволення перевищило критичну межу! Будь-якої миті у віддалених чи захоплених областях може спалахнути нова незалежна держава.'
                    : 'Unrest has passed the critical threshold! Peripheral or captured regions may break away into a new independent state.'}
                </span>
              </div>
            )}
          </div>

          {/* Active Modifiers */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[13px] border-2 border-[#161c24] bg-[#363f4c] p-3 text-center">
              <Coins className="mx-auto h-4 w-4 text-[#ffe170]" />
              <div className="mt-1 text-[10.5px] font-bold text-white/75">
                {uk ? 'Податки' : 'Tax Income'}
              </div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-extrabold ${
                  trustMods.trustTaxPenaltyPct + trustMods.sabotageTaxPenaltyPct < 0
                    ? 'text-[#ff8f8f]'
                    : 'text-[#8ef096]'
                }`}
              >
                {trustMods.trustTaxPenaltyPct + trustMods.sabotageTaxPenaltyPct === 0
                  ? '100%'
                  : `${Math.round(trustMods.taxFactor * 100)}%`}
              </div>
            </div>

            <div className="rounded-[13px] border-2 border-[#161c24] bg-[#363f4c] p-3 text-center">
              <Footprints className="mx-auto h-4 w-4 text-[#9dd4ff]" />
              <div className="mt-1 text-[10.5px] font-bold text-white/75">
                {uk ? 'Швидкість армії' : 'Army Speed'}
              </div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-extrabold ${
                  totalSpeedPenalty < 0 ? 'text-[#ff8f8f]' : 'text-[#8ef096]'
                }`}
              >
                {totalSpeedPenalty === 0 ? '100%' : `${Math.max(45, 100 + totalSpeedPenalty)}%`}
              </div>
            </div>

            <div className="rounded-[13px] border-2 border-[#161c24] bg-[#363f4c] p-3 text-center">
              <Wrench className="mx-auto h-4 w-4 text-[#c2cddb]" />
              <div className="mt-1 text-[10.5px] font-bold text-white/75">
                {uk ? 'Виробництво' : 'Production'}
              </div>
              <div
                className={`mt-0.5 font-mono text-[15px] font-extrabold ${
                  trustMods.sabotageActive ? 'text-[#ff8f8f]' : 'text-[#8ef096]'
                }`}
              >
                {trustMods.sabotageActive ? `${Math.round(trustMods.prodFactor * 100)}%` : '100%'}
              </div>
            </div>
          </div>

          {economy.sabotageDaysLeft > 0 && (
            <div className="flex items-center gap-2 rounded-[11px] border border-[#f59e0b]/80 bg-[#4c3416] px-3 py-2 text-[11.5px] font-bold text-[#ffdca2]">
              <TrendingDown className="h-4 w-4 shrink-0 text-[#fbbf24]" />
              <span>
                {uk
                  ? `Ворожий саботаж на заводах! Ще ${economy.sabotageDaysLeft} дн. (-25% податки, -35% випуск зброї).`
                  : `Enemy factory sabotage active! ${economy.sabotageDaysLeft}d left (-25% taxes, -35% arms output).`}
              </span>
            </div>
          )}

          {/* Active Trade-Off Laws */}
          <div className="rounded-[15px] border-2 border-[#161c24] bg-[#303742]/90 p-3.5">
            <h3 className="text-[12.5px] font-extrabold tracking-wide text-white/90 uppercase">
              {uk ? `Активні закони (${enactedPolicies.length}/2)` : `Active Laws (${enactedPolicies.length}/2)`}
            </h3>
            {enactedPolicies.length === 0 ? (
              <p className="mt-1.5 text-xs font-medium text-white/70">
                {uk
                  ? 'Жоден спеціальний закон ще не прийнято.'
                  : 'No special laws enacted yet.'}
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {enactedPolicies.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-[9px] border border-[#6e7b8e]/70 bg-[#252b35]/90 px-2.5 py-2 text-[11.5px]"
                  >
                    <div className="font-bold text-white">{p.title[language]}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5 font-mono text-[10.5px] font-bold">
                      <span className="rounded bg-[#1f3b25] px-1.5 py-0.5 text-[#8ef096]">
                        + {p.buffLabel[language]}
                      </span>
                      <span className="rounded bg-[#3f1c1e] px-1.5 py-0.5 text-[#ff9393]">
                        − {p.debuffLabel[language]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onClose();
                onOpenCountrySelect();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[11px] border-2 border-[#161c24] bg-[#495362] px-3.5 text-xs font-bold text-white shadow hover:brightness-110"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{uk ? 'Змінити країну' : 'Switch Country'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onClose();
                onOpenPolicies();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[11px] border-2 border-[#161c24] bg-gradient-to-b from-[#6ea6df] to-[#3f6ea6] px-4 text-xs font-bold text-white shadow hover:brightness-110"
            >
              <Landmark className="h-3.5 w-3.5" />
              <span>{uk ? 'Закони / Уряд' : 'Laws & Government'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
