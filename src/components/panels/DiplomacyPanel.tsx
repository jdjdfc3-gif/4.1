import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Coins,
  Flame,
  Gavel,
  Globe,
  Handshake,
  Megaphone,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Star,
  Swords,
  UserCheck,
  AlertTriangle,
  Eye,
} from 'lucide-react';
import type { Language } from '../../data/content';
import {
  computeAggressorResistance,
  computePlayerInfluence,
  getCountryIdeology,
  getMicrostateInfluenceBonus,
  getMicrostateProtectionDays,
  type PressureVerdictResult,
} from '../../data/ideologiesData';
import {
  getCountryCapitalName,
  getEffectiveSpyLevel,
  IDEOLOGY_LABELS,
  POLICIES_BY_IDEOLOGY,
  type ActiveWar,
  type CountryEconomyState,
  type DiplomacyRelation,
} from '../../data/strategyData';
import type { CountryData } from '../../map/provinceGenerator';
import { playHoverTick, playSubtleClick } from '../../utils/sound';
import { CountryFlag } from '../CountryFlag';
import { MICROSTATE_IDS } from '../CountrySelectModal';
import { PanelShell } from './PanelShell';
import {
  getInitialRelationOpinion,
  getRelationLabel,
  MAX_ALLIANCES,
} from '../../game/aiController';

interface DiplomacyPanelProps {
  playerCountry: CountryData;
  countries: CountryData[];
  economy: CountryEconomyState;
  wars: ActiveWar[];
  lastVerdict: { warId: string; result: PressureVerdictResult } | null;
  language: Language;
  soundEnabled: boolean;
  initialSelectedId?: string | null;
  onFocusCountry: (country: CountryData) => void;
  onDiplomacyAction: (
    targetId: string,
    action:
      | 'improve'
      | 'trade'
      | 'guarantee'
      | 'nap'
      | 'alliance'
      | 'break_alliance'
      | 'trade_alliance'
      | 'break_trade_alliance'
      | 'sanction'
      | 'denounce'
      | 'justify_war'
      | 'declare_war'
      | 'offer_peace'
  ) => void;
  onPressureAggressor: (warId: string) => void;
  allianceCooldowns?: Record<string, number>;
  controlsEnemyCapital?: (targetId: string) => boolean;
  onForceCapitulate?: (targetId: string) => void;
  getTargetIntel?: (targetId: string) => {
    peopleTrust: number;
    sabotageDaysLeft: number;
    debuffCount: number;
  } | null;
  onUpgradeSpyNetwork?: () => void;
  onEspionageAction?: (
    targetId: string,
    op: 'propaganda' | 'sabotage' | 'separatism'
  ) => void;
  onClose: () => void;
}

type DiploFilter = 'all' | 'atwar' | 'microstates' | 'major';
type DiploTab = 'overview' | 'intel' | 'covert';

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.55)';

export function DiplomacyPanel({
  playerCountry,
  countries,
  economy,
  wars,
  lastVerdict,
  language,
  soundEnabled,
  initialSelectedId,
  onFocusCountry,
  onDiplomacyAction,
  onPressureAggressor,
  allianceCooldowns,
  controlsEnemyCapital,
  onForceCapitulate,
  getTargetIntel,
  onUpgradeSpyNetwork,
  onEspionageAction,
  onClose,
}: DiplomacyPanelProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DiploFilter>('all');
  const [tab, setTab] = useState<DiploTab>('overview');
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId ?? playerCountry.id);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const selectedCooldownUntil = allianceCooldowns?.[selectedId] ?? 0;
  useEffect(() => {
    if (selectedCooldownUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= selectedCooldownUntil) window.clearInterval(id);
    }, 500);
    return () => window.clearInterval(id);
  }, [selectedCooldownUntil]);

  const uk = language === 'uk';

  const activeWars = useMemo(() => wars.filter((w) => w.status === 'active'), [wars]);
  const warByAggressorId = useMemo(() => {
    const m = new Map<string, ActiveWar>();
    for (const w of activeWars) m.set(w.aggressorId, w);
    return m;
  }, [activeWars]);

  const playerInfluence = useMemo(
    () => computePlayerInfluence(playerCountry, economy),
    [playerCountry, economy]
  );

  const isMicroPlayer = MICROSTATE_IDS.has(playerCountry.id);
  const pressureCostPP = isMicroPlayer ? 8 : 15;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = countries.filter((c) => {
      if (c.provinceCount <= 0 && c.id !== playerCountry.id) return false;
      if (filter === 'microstates' && !MICROSTATE_IDS.has(c.id)) return false;
      if (filter === 'major' && c.provinceCount < 25) return false;
      if (filter === 'atwar' && !warByAggressorId.has(c.id)) return false;
      if (!q) return true;
      return (
        c.meta.en.toLowerCase().includes(q) ||
        c.meta.uk.toLowerCase().includes(q) ||
        c.meta.code.toLowerCase().includes(q)
      );
    });
    return filtered.sort((a, b) => {
      if (a.id === playerCountry.id) return -1;
      if (b.id === playerCountry.id) return 1;
      const aWar = warByAggressorId.has(a.id) ? 0 : 1;
      const bWar = warByAggressorId.has(b.id) ? 0 : 1;
      if (aWar !== bWar) return aWar - bWar;
      return a.meta[language].localeCompare(b.meta[language], uk ? 'uk' : 'en');
    });
  }, [countries, filter, query, language, playerCountry.id, uk, warByAggressorId]);

  const target = countries.find((c) => c.id === selectedId) ?? playerCountry;
  const isSelf = target.id === playerCountry.id;
  const targetIdeology = isSelf
    ? economy.ideology
    : target.ideologyOverride ?? getCountryIdeology(target.meta.code);
  const relation: DiplomacyRelation = economy.relations[target.id] ?? {
    opinion: isSelf ? 100 : getInitialRelationOpinion(economy.ideology, targetIdeology),
    status: 'neutral',
  };
  const clampedOpinion = Math.max(-100, Math.min(100, Math.round(relation.opinion)));
  const relationTierLabel = getRelationLabel(clampedOpinion, language);
  const allianceCount = useMemo(
    () => Object.values(economy.relations).filter((r) => r.status === 'alliance').length,
    [economy.relations]
  );
  const capitalName =
    target.capitalCityName?.[language] ??
    getCountryCapitalName(target.meta.code, target.meta.en, target.meta.uk, language);

  const activeWarAsAggressor = warByAggressorId.get(target.id) ?? null;
  const activeWarWithPlayer = activeWars.find(
    (w) =>
      (w.aggressorId === playerCountry.id && w.defenderId === target.id) ||
      (w.defenderId === playerCountry.id && w.aggressorId === target.id)
  ) ?? null;
  const targetOtherWars = activeWars.filter(
    (w) =>
      (w.aggressorId === target.id || w.defenderId === target.id) &&
      w.aggressorId !== playerCountry.id &&
      w.defenderId !== playerCountry.id
  );
  const hasJustifiedWar = economy.justifiedWarGoals.includes(target.id);
  const defenderCountry = activeWarAsAggressor
    ? countries.find((c) => c.id === activeWarAsAggressor.defenderId) ?? null
    : null;
  const resistance = activeWarAsAggressor ? computeAggressorResistance(target) : 0;
  const targetProtectionDays = isSelf
    ? economy.protectionDaysLeft
    : getMicrostateProtectionDays(target.meta.code);
  const targetMicroInfluence = getMicrostateInfluenceBonus(target.meta.code);
  const targetVerdict =
    activeWarAsAggressor && lastVerdict?.warId === activeWarAsAggressor.id
      ? lastVerdict.result
      : null;
  const isAllied = relation.status === 'alliance';
  const isTradeAllied = (economy.tradeAllies ?? []).includes(target.id);
  const allianceCooldownSec = Math.max(0, Math.ceil(((allianceCooldowns?.[target.id] ?? 0) - nowMs) / 1000));

  return (
    <PanelShell
      title={uk ? 'Дипломатія' : 'Diplomacy'}
      icon={<Handshake className="h-6 w-6 text-[#f5cfa8]" />}
      helpText={
        uk
          ? 'Обирайте держави та тисніть на агресорів у війнах. Вирок виносить загальна система, враховуючи вашу Сферу впливу.'
          : 'Inspect nations and pressure aggressors at war. The global verdict system decides peace based on your Influence.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[980px]"
    >
      {/* Top Influence Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#ffd45c]/50 bg-[#364150]/90 px-3.5 py-2 text-xs font-bold">
        <span className="inline-flex items-center gap-2 text-[#ffe170]">
          <Globe className="h-4 w-4 text-[#79d7ff]" />
          {uk ? 'Ваша сфера впливу:' : 'Your Sphere of Influence:'}
          <span className="rounded-[6px] border border-[#161c24] bg-[#242c36] px-2 py-0.5 font-mono text-sm text-[#8ef096] tabular-nums">
            {playerInfluence}
          </span>
          {playerCountry.meta.code === 'VA' && (
            <span className="text-[#ffd985]">
              ({uk ? 'Моральний авторитет Святого Престолу +65' : 'Holy See Authority +65'})
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-3 text-white/90">
          <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#5ea8e6]/60 bg-[#1e3852]/80 px-2.5 py-0.5 text-[#b8deff] tabular-nums">
            <Handshake className="h-3.5 w-3.5" />
            {uk
              ? `Альянси: ${allianceCount}/${MAX_ALLIANCES}`
              : `Alliances: ${allianceCount}/${MAX_ALLIANCES}`}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-[#ff8f8f]" />
            {uk
              ? `Активних війн: ${activeWars.length}`
              : `Active Wars: ${activeWars.length}`}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[276px_1fr]">
        {/* Left Country List */}
        <div className="flex max-h-[58vh] flex-col rounded-[16px] border border-[#181f29]/60 bg-[#404854]/65 p-2.5">
          <div className="mb-2.5 flex gap-2">
            <div className="flex min-w-0 flex-1 items-center rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#97a0ad] to-[#6e7785] px-2.5">
              <Search className="mr-1.5 h-3.5 w-3.5 shrink-0 text-[#dbeeff]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={uk ? 'Пошук' : 'Search'}
                className="min-h-[34px] w-full bg-transparent text-xs font-bold text-white placeholder:text-white/85 focus:outline-none"
                style={{ textShadow: OUTLINE }}
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value as DiploFilter)}
              className="min-h-[38px] cursor-pointer rounded-[12px] border-2 border-[#161c24] bg-[#7a8391] px-2 text-xs font-bold text-white focus:outline-none"
            >
              <option value="all">{uk ? 'Усі' : 'All'}</option>
              <option value="atwar">{uk ? 'У війні' : 'At War'}</option>
              <option value="major">{uk ? 'Великі' : 'Major'}</option>
              <option value="microstates">{uk ? 'Міні' : 'Micro'}</option>
            </select>
          </div>

          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1 [scrollbar-color:#262f3b_transparent] [scrollbar-width:thin]">
            {list.map((c) => {
              const active = c.id === target.id;
              const mine = c.id === playerCountry.id;
              const isAgg = warByAggressorId.has(c.id);
              const isProtected = getMicrostateProtectionDays(c.meta.code) > 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  onMouseEnter={() => playHoverTick(soundEnabled)}
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setSelectedId(c.id);
                  }}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[11px] border-2 px-2.5 transition-all ${
                    active
                      ? 'border-[#ffd45c] bg-gradient-to-b from-[#9aa5b5] to-[#6a7482]'
                      : isAgg
                        ? 'border-[#e05252] bg-gradient-to-b from-[#8f5c5c] to-[#684040] hover:brightness-105'
                        : 'border-[#161c24] bg-gradient-to-b from-[#8b94a2] to-[#666f7d] hover:brightness-105'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CountryFlag
                      code={c.meta.code}
                      fallbackColor={c.meta.color}
                      isFreeState={c.meta.isFreeState}
                      separatistFlag={c.meta.separatistFlag}
                      className="h-[22px] w-[34px] shrink-0 rounded-[3px]"
                    />
                    <span
                      className="truncate text-[14px] font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {c.meta[language]}
                    </span>
                  </div>
                  {mine ? (
                    <Star className="h-4 w-4 shrink-0 fill-[#ffd43b] text-[#1d180a]" />
                  ) : isAgg ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#ffb0b0]" />
                  ) : isProtected ? (
                    <Shield className="h-4 w-4 shrink-0 text-[#79d7ff]" />
                  ) : (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/50 text-[10px] text-white/90">
                      ☮
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className="flex flex-col rounded-[16px] border border-[#181f29]/60 bg-[#48505d]/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <CountryFlag
                  code={target.meta.code}
                  fallbackColor={target.meta.color}
                  isFreeState={target.meta.isFreeState}
                  separatistFlag={target.meta.separatistFlag}
                  className="h-[66px] w-[104px] rounded-[8px] shadow-xl"
                />
                <span className="absolute -right-2 -bottom-2 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#161c24] bg-[#2a313c] text-white shadow">
                  <UserCheck className="h-4 w-4 text-[#ffd45c]" />
                </span>
              </div>
              <div>
                <h3
                  className="font-display text-3xl leading-none font-bold text-white"
                  style={{ textShadow: OUTLINE }}
                >
                  {target.meta[language]}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm font-bold">
                  <span className="inline-flex items-center gap-1.5 text-[#a9c8ff]">
                    <Sparkles className="h-4 w-4" />
                    {IDEOLOGY_LABELS[targetIdeology][language]}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      onFocusCountry(target);
                      onClose();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] px-1.5 py-0.5 text-[#ffe170] hover:bg-white/10"
                    title={uk ? 'Перейти до столиці' : 'Fly to capital'}
                  >
                    <Star className="h-3.5 w-3.5 fill-[#ffd43b] text-[#1d180a]" />
                    <span>{capitalName}</span>
                    <Search className="h-3.5 w-3.5 text-[#9dd4ff]" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-[12px] border-2 border-[#161c24] bg-[#3f4754] px-3.5 py-1.5 text-sm font-bold text-[#ffd966] shadow">
                <Handshake className="h-4 w-4" />
                {isSelf
                  ? uk
                    ? 'Ваша держава'
                    : 'Your Nation'
                  : activeWarWithPlayer
                    ? uk
                      ? 'У війні з вами'
                      : 'At War With You'
                    : activeWarAsAggressor
                      ? uk
                        ? 'Агресор у війні'
                        : 'Aggressor at War'
                      : relation.status === 'alliance'
                        ? uk
                          ? 'Альянс'
                          : 'Alliance'
                        : relation.status === 'nap'
                          ? uk
                            ? 'Пакт про ненапад'
                            : 'Non-Aggression'
                          : relation.status === 'guarantee'
                            ? uk
                              ? 'Гарантія'
                              : 'Guaranteed'
                            : relation.status === 'trade'
                              ? uk
                                ? 'Торговий пакт'
                                : 'Trade Pact'
                              : relation.status === 'sanctioned'
                                ? uk
                                  ? 'Під санкціями'
                                  : 'Sanctioned'
                                : relation.status === 'rival'
                                  ? uk
                                    ? 'Суперник'
                                    : 'Rival'
                                  : relation.status === 'friendly'
                                    ? uk
                                      ? 'Дружня'
                                      : 'Friendly'
                                    : uk
                                      ? 'Незалежна'
                                      : 'Independent'}
              </span>
              {isTradeAllied && !isSelf && (
                <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#34d399]/60 bg-[#153e32] px-2.5 py-0.5 text-[11px] font-bold text-[#a7f3d0]">
                  <Coins className="h-3 w-3" />
                  {uk ? 'Торговельний альянс' : 'Trade Alliance'}
                </span>
              )}
              {targetProtectionDays > 0 && (
                <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#79d7ff]/60 bg-[#214059] px-2.5 py-0.5 text-[11px] font-bold text-[#9ee3ff]">
                  <Shield className="h-3 w-3" />
                  {uk
                    ? `Недоторканність: ${targetProtectionDays} дн.`
                    : `Protected: ${targetProtectionDays}d`}
                </span>
              )}
            </div>
          </div>

          {/* Subtabs */}
          <div className="mt-4 flex gap-1.5 border-b border-white/12 pb-2">
            {(
              [
                ['overview', uk ? 'Огляд' : 'Overview'],
                ['intel', uk ? 'Розвідка' : 'Intel'],
                ['covert', uk ? 'Спецоперації' : 'Covert Ops'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  setTab(id);
                }}
                className={`cursor-pointer rounded-[10px] border-2 px-4 py-1.5 text-sm font-bold transition-colors ${
                  tab === id
                    ? 'border-[#161c24] bg-[#7f8896] text-white'
                    : 'border-transparent bg-transparent text-white/75 hover:text-white'
                }`}
                style={{ textShadow: OUTLINE }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="mt-3 flex-1 rounded-[14px] border border-[#181f29]/50 bg-[#5b6472]/60 p-4 text-white">
            {tab === 'overview' && (
              <div className="space-y-4">
                {/* Active War Pressure Aggressor Card */}
                {activeWarAsAggressor && !isSelf && (
                  <div className="rounded-[12px] border-2 border-[#e05252] bg-[#4a2626]/90 p-3.5 shadow-lg">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[#ffb0b0]">
                          <AlertTriangle className="h-4 w-4" />
                          <span>
                            {uk
                              ? `Війна проти: ${defenderCountry?.meta.uk ?? activeWarAsAggressor.defenderCode}`
                              : `At war against: ${defenderCountry?.meta.en ?? activeWarAsAggressor.defenderCode}`}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-white/90">
                          <span>
                            {uk ? 'Ваш вплив:' : 'Your Influence:'}{' '}
                            <span className="text-[#8ef096]">{playerInfluence}</span>
                          </span>
                          <span>
                            {uk ? 'Тиск коаліції:' : 'Coalition Pressure:'}{' '}
                            <span className="text-[#ffe066]">
                              +{activeWarAsAggressor.pressureScore}
                            </span>
                          </span>
                          <span>
                            {uk ? 'Опір агресора:' : 'Resistance:'}{' '}
                            <span className="text-[#ff9393]">{resistance}</span>
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={economy.politicalPower < pressureCostPP}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onPressureAggressor(activeWarAsAggressor.id);
                        }}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#f0c243] to-[#c28e1b] px-4 text-xs font-bold text-[#1a1405] shadow hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
                      >
                        <Gavel className="h-4 w-4" />
                        <span>
                          {uk
                            ? `Надавити на агресора (-${pressureCostPP} ПВ)`
                            : `Pressure Aggressor (-${pressureCostPP} PP)`}
                        </span>
                      </button>
                    </div>

                    {targetVerdict && (
                      <div
                        className={`mt-3 rounded-[9px] border px-3 py-2 text-xs font-bold ${
                          targetVerdict.verdict === 'peace'
                            ? 'border-[#78df82] bg-[#25442b] text-[#9bf5a2]'
                            : targetVerdict.verdict === 'deescalate'
                              ? 'border-[#ffd45c] bg-[#4a3e1f] text-[#ffe58f]'
                              : 'border-[#f87171] bg-[#4f2020] text-[#ffb0b0]'
                        }`}
                      >
                        {targetVerdict.verdict === 'peace'
                          ? uk
                            ? `Вирок системи: МИР ДОСЯГНУТО! Тиск (${targetVerdict.totalPressure}) перевищив опір (${targetVerdict.resistance}).`
                            : `Verdict: PEACE ENFORCED! Pressure (${targetVerdict.totalPressure}) exceeded resistance (${targetVerdict.resistance}).`
                          : targetVerdict.verdict === 'deescalate'
                            ? uk
                              ? `Вирок: Часткова деескалація. Тиск ${targetVerdict.totalPressure} vs опір ${targetVerdict.resistance}. Додано +${targetVerdict.addedPressure} тиску коаліції!`
                              : `Verdict: Partial de-escalation. Pressure ${targetVerdict.totalPressure} vs ${targetVerdict.resistance}. Added +${targetVerdict.addedPressure} coalition pressure!`
                            : uk
                              ? `Вирок: Відхилено (${targetVerdict.totalPressure} vs ${targetVerdict.resistance}). Підвищуйте вплив або повторіть (+${targetVerdict.addedPressure} тиску).`
                              : `Verdict: Rejected (${targetVerdict.totalPressure} vs ${targetVerdict.resistance}). Raise Influence or retry (+${targetVerdict.addedPressure} pressure).`}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <h4
                    className="text-base font-bold text-[#ffb169]"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Статус держави' : 'Nation Status'}
                  </h4>
                  <p className="mt-1 text-sm font-semibold text-white/90">
                    {uk
                      ? `Провінцій: ${target.provinceCount}`
                      : `Provinces: ${target.provinceCount}`}
                    {targetMicroInfluence > 0 && (
                      <span className="ml-2 text-[#ffe170]">
                        ·{' '}
                        {uk
                          ? `Бонус впливу міні-держави: +${targetMicroInfluence}`
                          : `Micro-state Influence Buff: +${targetMicroInfluence}`}
                      </span>
                    )}
                  </p>
                </div>

                {!isSelf && (
                  <div className="space-y-2.5 border-t border-white/15 pt-3">
                    {/* Visual -100 .. +100 Diplomatic Relations Scale */}
                    <div className="rounded-[11px] border border-[#161c24]/70 bg-[#323a46]/85 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-white/90">
                          {uk ? 'Шкала стосунків' : 'Relations Scale'}
                          <span className="ml-2 font-semibold text-[#ffe082]">
                            · {relationTierLabel}
                          </span>
                        </span>
                        <span
                          className={`font-mono text-sm tabular-nums ${
                            clampedOpinion > 0
                              ? 'text-[#6ef087]'
                              : clampedOpinion < 0
                                ? 'text-[#ff7878]'
                                : 'text-[#e2e8f0]'
                          }`}
                        >
                          {clampedOpinion > 0 ? `+${clampedOpinion}` : clampedOpinion}
                        </span>
                      </div>
                      <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full border border-[#161c24] bg-[#1e242d]">
                        {/* Negative (Left) or Positive (Right) fill from center 0 */}
                        {clampedOpinion < 0 && (
                          <div
                            className="absolute top-0 bottom-0 bg-gradient-to-l from-[#ef6a4a] to-[#b91c1c] transition-all duration-300"
                            style={{
                              right: '50%',
                              width: `${Math.abs(clampedOpinion) / 2}%`,
                            }}
                          />
                        )}
                        {clampedOpinion > 0 && (
                          <div
                            className="absolute top-0 bottom-0 bg-gradient-to-r from-[#57c26f] to-[#16a34a] transition-all duration-300"
                            style={{
                              left: '50%',
                              width: `${clampedOpinion / 2}%`,
                            }}
                          />
                        )}
                        {/* Center 0 tick */}
                        <div className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-white/80" />
                      </div>
                      <div className="mt-1 flex justify-between text-[9.5px] font-bold tracking-wide text-white/60">
                        <span className="text-[#ff9c9c]">-100 {uk ? 'Люта ворожнеча' : 'Hostile'}</span>
                        <span>0 {uk ? 'Нейтралітет' : 'Neutral'}</span>
                        <span className="text-[#9bf5ad]">+100 {uk ? 'Братній союз' : 'Alliance'}</span>
                      </div>
                    </div>

                    {/* Friendly & Treaty Diplomacy */}
                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                      <button
                        type="button"
                        disabled={economy.politicalPower < 10}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'improve');
                        }}
                        className="cursor-pointer rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#6fa077] to-[#4b7552] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {uk ? 'Покращити (-10 ПВ)' : 'Improve (-10 PP)'}
                      </button>
                      <button
                        type="button"
                        disabled={economy.politicalPower < 15}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'trade');
                        }}
                        className="cursor-pointer rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#6f90b4] to-[#4c6988] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {uk ? 'Торгівля (-15 ПВ)' : 'Trade (-15 PP)'}
                      </button>
                      <button
                        type="button"
                        disabled={economy.politicalPower < 20}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'nap');
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#5c8d94] to-[#3f646b] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ScrollText className="h-3.5 w-3.5 shrink-0" />
                        <span>{uk ? 'Ненапад (-20 ПВ)' : 'NAP (-20 PP)'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={economy.politicalPower < 25}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'guarantee');
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#a8925b] to-[#7c6a3d] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Shield className="h-3.5 w-3.5 shrink-0" />
                        <span>{uk ? 'Гарантія (-25 ПВ)' : 'Guarantee (-25 PP)'}</span>
                      </button>
                      {isAllied ? (
                        <button
                          type="button"
                          title={
                            uk
                              ? 'Розірвати альянс (-25 до стосунків, перемир’я) — звільняє слот для нового союзника'
                              : 'Break alliance (-25 opinion, truce) — frees up an alliance slot'
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'break_alliance');
                          }}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#a84444] to-[#782c2c] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110"
                        >
                          <Ban className="h-3.5 w-3.5 shrink-0" />
                          <span>{uk ? 'Розірвати альянс' : 'Break Alliance'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={
                            !!activeWarWithPlayer ||
                            allianceCooldownSec > 0 ||
                            allianceCount >= MAX_ALLIANCES
                          }
                          title={
                            allianceCount >= MAX_ALLIANCES
                              ? uk
                                ? `Досягнуто ліміт альянсів (${MAX_ALLIANCES}/${MAX_ALLIANCES})`
                                : `Alliance limit reached (${MAX_ALLIANCES}/${MAX_ALLIANCES})`
                              : activeWarWithPlayer
                                ? uk
                                  ? 'Неможливо під час війни'
                                  : 'Unavailable while at war'
                                : allianceCooldownSec > 0
                                  ? uk
                                    ? `Повторна пропозиція через ${allianceCooldownSec} с`
                                    : `Retry available in ${allianceCooldownSec}s`
                                  : uk
                                    ? 'ШІ оцінює ідеологію, армію, експансію, війни та загрози (-40 ПВ у разі згоди)'
                                    : 'AI evaluates ideology, army, expansion, wars & threats (-40 PP on accept)'
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'alliance');
                          }}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#4c86b5] to-[#315d82] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Handshake className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {allianceCount >= MAX_ALLIANCES
                              ? uk
                                ? `Ліміт (${allianceCount}/${MAX_ALLIANCES})`
                                : `Limit (${allianceCount}/${MAX_ALLIANCES})`
                              : allianceCooldownSec > 0
                                ? uk
                                  ? `Альянс (${allianceCooldownSec}с)`
                                  : `Alliance (${allianceCooldownSec}s)`
                                : uk
                                  ? 'Запропонувати альянс'
                                  : 'Propose Alliance'}
                          </span>
                        </button>
                      )}
                      {isTradeAllied ? (
                        <button
                          type="button"
                          title={
                            uk
                              ? 'Розірвати торговельний альянс (припиняє партнерство обміну ресурсами)'
                              : 'Break trade alliance (ends resource exchange partnership)'
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'break_trade_alliance');
                          }}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#9c6a2e] to-[#6e481c] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110"
                        >
                          <Ban className="h-3.5 w-3.5 shrink-0" />
                          <span>{uk ? 'Розірвати торг. альянс' : 'Break Trade Alliance'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!!activeWarWithPlayer}
                          title={
                            activeWarWithPlayer
                              ? uk
                                ? 'Неможливо під час війни'
                                : 'Unavailable while at war'
                              : uk
                                ? 'Торговельний альянс для регулярного обміну ресурсами (НЕ дає права проходу військ)'
                                : 'Trade alliance for regular resource exchange (does NOT grant military access)'
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'trade_alliance');
                          }}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#2f9e73] to-[#1f6d4f] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Coins className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {uk ? 'Торговельний альянс' : 'Trade Alliance'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={economy.politicalPower < 10}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'denounce');
                        }}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#8b6b5c] to-[#63483b] px-2.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Megaphone className="h-3.5 w-3.5 shrink-0" />
                        <span>{uk ? 'Осудити (-10 ПВ)' : 'Denounce (-10 PP)'}</span>
                      </button>
                    </div>

                    {/* Sanctions & War Justification (50 PP) / Declare War / Peace */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={economy.politicalPower < 15}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onDiplomacyAction(target.id, 'sanction');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#9e6942] to-[#704628] px-3 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Ban className="h-3.5 w-3.5 shrink-0" />
                        <span>{uk ? 'Санкції (-15 ПВ)' : 'Sanctions (-15 PP)'}</span>
                      </button>

                      {activeWarWithPlayer ? (
                        <>
                          <button
                            type="button"
                            disabled={economy.politicalPower < 20}
                            onClick={() => {
                              playSubtleClick(soundEnabled);
                              onDiplomacyAction(target.id, 'offer_peace');
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#4f9973] to-[#316e4e] px-3.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Handshake className="h-3.5 w-3.5 shrink-0" />
                            <span>{uk ? 'Запропонувати мир (-20 ПВ)' : 'Offer Peace (-20 PP)'}</span>
                          </button>
                          {onForceCapitulate && (
                            <button
                              type="button"
                              disabled={!controlsEnemyCapital?.(target.id)}
                              title={
                                controlsEnemyCapital?.(target.id)
                                  ? uk
                                    ? 'Ви контролюєте столицю ворога — примусити до капітуляції!'
                                    : 'You control enemy capital — force capitulation!'
                                  : uk
                                    ? 'Спочатку захопіть столицю цієї держави!'
                                    : 'Capture their capital first!'
                              }
                              onClick={() => {
                                playSubtleClick(soundEnabled);
                                onForceCapitulate(target.id);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#ffe082] bg-gradient-to-b from-[#f0c243] to-[#b88619] px-3.5 py-2 text-[11.5px] font-bold text-[#1a1405] shadow hover:brightness-110 disabled:cursor-not-allowed disabled:border-[#161c24] disabled:opacity-50"
                            >
                              <Gavel className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {uk
                                  ? 'Примусити до капітуляції'
                                  : 'Force Capitulation'}
                              </span>
                            </button>
                          )}
                        </>
                      ) : hasJustifiedWar ? (
                        <button
                          type="button"
                          disabled={targetProtectionDays > 0 || isAllied}
                          title={
                            isAllied
                              ? uk
                                ? 'Неможливо атакувати союзника'
                                : 'Cannot declare war on an ally'
                              : targetProtectionDays > 0
                                ? uk
                                  ? `Недоторканність ще ${targetProtectionDays} дн.`
                                  : `Protected for ${targetProtectionDays}d`
                                : undefined
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'declare_war');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#ffb3b3] bg-gradient-to-b from-[#c43b3b] to-[#8a1f1f] px-3.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Swords className="h-3.5 w-3.5 shrink-0" />
                          <span>{uk ? 'Оголосити війну!' : 'Declare War!'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={economy.politicalPower < 50 || targetProtectionDays > 0 || isAllied}
                          title={
                            isAllied
                              ? uk
                                ? 'Неможливо готувати війну проти союзника'
                                : 'Cannot justify war against an ally'
                              : targetProtectionDays > 0
                                ? uk
                                  ? `Недоторканність міні-держави ще ${targetProtectionDays} дн.`
                                  : `Micro-state protected for ${targetProtectionDays}d`
                                : targetOtherWars.length > 0
                                  ? uk
                                    ? 'Країна вже воює — підготуйте обвинувачення для другого фронту (-50 ПВ)'
                                    : 'Already at war — justify a second front (-50 PP)'
                                  : uk
                                    ? 'Готує привід для війни (-50 ПВ)'
                                    : 'Prepares a war justification (-50 PP)'
                          }
                          onClick={() => {
                            playSubtleClick(soundEnabled);
                            onDiplomacyAction(target.id, 'justify_war');
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#a84242] to-[#732626] px-3.5 py-2 text-[11.5px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Flame className="h-3.5 w-3.5 shrink-0 text-[#ffd599]" />
                          <span>
                            {uk
                              ? 'Підготувати обвинувачення війни (-50 ПВ)'
                              : 'Justify War Goal (-50 PP)'}
                          </span>
                        </button>
                      )}
                    </div>
                    {!activeWarWithPlayer && targetOtherWars.length > 0 && (
                      <div className="mt-1 rounded-[9px] border border-[#ffd45c]/60 bg-[#4a3e1f]/75 px-2.5 py-1.5 text-[11px] font-bold text-[#ffe58f]">
                        {uk
                          ? `Держава вже у війні (фронтів: ${targetOtherWars.length}). Ви можете без обмежень підготувати обвинувачення й відкрити другий фронт!`
                          : `Target is already at war (${targetOtherWars.length} front(s)). You may freely justify and open a second front!`}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {tab === 'intel' && (() => {
              const spyLevel = getEffectiveSpyLevel(economy);
              const infiltrated = (economy.infiltratedTargets?.[target.id] ?? 0) > 0;
              const canSeeTrust = isSelf || spyLevel >= 1 || infiltrated;
              const intelData = isSelf
                ? {
                    peopleTrust: Math.round(economy.peopleTrust ?? 78),
                    sabotageDaysLeft: economy.sabotageDaysLeft ?? 0,
                    debuffCount: economy.activePolicies.filter((id) => {
                      const pol = (POLICIES_BY_IDEOLOGY[economy.ideology] ?? []).find((p) => p.id === id);
                      return Boolean(pol && (pol.apply.trustDelta ?? 0) < 0);
                    }).length,
                  }
                : getTargetIntel?.(target.id) ?? null;
              const tTrust = intelData ? Math.max(0, Math.min(100, Math.round(intelData.peopleTrust))) : 75;
              const tUnrest = 100 - tTrust;
              const barColor =
                tTrust >= 65
                  ? 'from-[#3fb950] to-[#238636]'
                  : tTrust >= 35
                    ? 'from-[#e3b341] to-[#b08800]'
                    : 'from-[#f85149] to-[#b62324]';
              const riskLabel =
                tTrust >= 65
                  ? uk ? 'Низький' : 'Low'
                  : tTrust >= 35
                    ? uk ? 'Середній' : 'Elevated'
                    : uk ? 'КРИТИЧНИЙ' : 'CRITICAL';
              return (
                <div className="space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#9dd4ff]">
                      <Eye className="h-4 w-4" />
                      <span>{uk ? 'Розвіддані держави' : 'State Intelligence'}</span>
                    </div>
                    <span className="rounded-[7px] border border-[#161c24] bg-[#2c3440] px-2 py-0.5 font-mono text-[11px] font-bold text-[#ffe170]">
                      {uk ? `Рівень шпигунства: ${spyLevel}/3` : `Spy Level: ${spyLevel}/3`}
                    </span>
                  </div>

                  {/* Public Trust Intel Card */}
                  {!canSeeTrust ? (
                    <div className="rounded-[12px] border-2 border-dashed border-[#708096] bg-[#2d3540]/90 p-3.5 text-center">
                      <div className="font-mono text-[15px] font-extrabold text-[#c8d2de]">
                        {uk
                          ? 'Довіра народу: ??? (Потрібна розвідка)'
                          : 'Public Trust: ??? (Intel Required)'}
                      </div>
                      <p className="mt-1 text-[11.5px] font-medium text-white/75">
                        {uk
                          ? 'Покращіть розвідмережу до Рівня 1 (у вкладці «Спецоперації» або через технології «Розвідка I–III»), щоб побачити невдоволення та ризик сепаратизму.'
                          : 'Upgrade your spy network to Level 1 (in Covert Ops or Intel I–III tech) to reveal unrest and separatism risk.'}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[12px] border-2 border-[#161c24] bg-[#2d3540]/95 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white">
                          {uk ? 'Довіра народу' : 'Public Trust'}
                        </span>
                        <span className="font-mono text-[16px] font-extrabold text-white tabular-nums">
                          {tTrust}%
                        </span>
                      </div>
                      <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-[#141a22] bg-[#1a2028]">
                        <div
                          className={`h-full bg-gradient-to-r transition-all ${barColor}`}
                          style={{ width: `${tTrust}%` }}
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold">
                        <span className="text-white/80">
                          {uk ? 'Незадоволеність' : 'Unrest'}:{' '}
                          <span className={tUnrest >= 65 ? 'text-[#ff8f8f]' : tUnrest >= 35 ? 'text-[#ffe170]' : 'text-[#8ef096]'}>
                            {tUnrest}%
                          </span>
                        </span>
                        <span
                          className={`rounded-[6px] border px-2 py-0.5 text-[10.5px] ${
                            tTrust < 35
                              ? 'border-[#e05656] bg-[#4f2020] text-[#ff9c9c]'
                              : tTrust < 65
                                ? 'border-[#b69738] bg-[#42381c] text-[#ffe170]'
                                : 'border-[#4f9f5b] bg-[#243d29] text-[#8ef096]'
                          }`}
                        >
                          {uk ? `Ризик сепаратизму: ${riskLabel}` : `Separatism Risk: ${riskLabel}`}
                        </span>
                      </div>
                      {intelData && intelData.sabotageDaysLeft > 0 && (
                        <div className="mt-2 rounded-[8px] border border-[#f59e0b]/70 bg-[#4c3416] px-2.5 py-1 text-[11px] font-bold text-[#ffdca2]">
                          {uk
                            ? `Активний саботаж на заводах: ще ${intelData.sabotageDaysLeft} дн.`
                            : `Active factory sabotage: ${intelData.sabotageDaysLeft}d remaining`}
                        </div>
                      )}
                      {intelData && intelData.debuffCount > 0 && (
                        <div className="mt-1.5 text-[11px] font-semibold text-[#ffb3b3]">
                          {uk
                            ? `Жорстких дебаф-законів: ${intelData.debuffCount}`
                            : `Harsh debuff laws active: ${intelData.debuffCount}`}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-[12px] text-white/80">
                    {uk
                      ? `Масштаб території: ${target.provinceCount} областей. Війська цієї країни видно на карті світу.`
                      : `Territorial scale: ${target.provinceCount} provinces. Deployed troops are visible on the world map.`}
                  </p>
                </div>
              );
            })()}

            {tab === 'covert' && (() => {
              if (isSelf) {
                return (
                  <p className="text-sm font-semibold text-white/90">
                    {uk
                      ? 'Неможливо проводити спецоперації проти власної держави.'
                      : 'Covert operations cannot target your own nation.'}
                  </p>
                );
              }
              const spyLevel = getEffectiveSpyLevel(economy);
              const upgradeCosts = [12000, 24000, 40000];
              const nextUpgradeCost = spyLevel < 3 ? upgradeCosts[spyLevel] : null;
              const intelData = getTargetIntel?.(target.id) ?? null;
              const tTrust = intelData ? Math.round(intelData.peopleTrust) : 75;
              const day = economy.gameDateDays;
              const cdProp = Math.max(0, (economy.espionageCooldowns?.[`${target.id}:propaganda`] ?? 0) - day);
              const cdSab = Math.max(0, (economy.espionageCooldowns?.[`${target.id}:sabotage`] ?? 0) - day);
              const cdSep = Math.max(0, (economy.espionageCooldowns?.[`${target.id}:separatism`] ?? 0) - day);

              const propDisabled = spyLevel < 1 || economy.treasury < 8000 || cdProp > 0;
              const sabDisabled = spyLevel < 2 || economy.treasury < 16000 || cdSab > 0;
              const sepDisabled =
                spyLevel < 3 || economy.treasury < 35000 || cdSep > 0 || tTrust >= 35;

              return (
                <div className="space-y-2.5 text-sm">
                  {/* Spy network upgrade bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border-2 border-[#161c24] bg-[#2e3642] px-3 py-2">
                    <div>
                      <div className="text-[12px] font-extrabold text-[#ffe170]">
                        {uk ? `Розвідмережа: Рівень ${spyLevel} / 3` : `Spy Network: Level ${spyLevel} / 3`}
                      </div>
                      <div className="text-[10.5px] font-medium text-white/75">
                        {uk
                          ? 'Підвищується тут або через технології «Розвідка I–III»'
                          : 'Upgraded here or via Intel I–III tech tree'}
                      </div>
                    </div>
                    {nextUpgradeCost !== null ? (
                      <button
                        type="button"
                        disabled={economy.treasury < nextUpgradeCost}
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onUpgradeSpyNetwork?.();
                        }}
                        className="cursor-pointer rounded-[9px] border-2 border-[#161c24] bg-gradient-to-b from-[#6ea6df] to-[#3f6ea6] px-3 py-1.5 text-[11px] font-bold text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {uk
                          ? `Покращити (${(nextUpgradeCost / 1000).toFixed(0)}k $)`
                          : `Upgrade (${(nextUpgradeCost / 1000).toFixed(0)}k $)`}
                      </button>
                    ) : (
                      <span className="rounded-[7px] border border-[#61c771] bg-[#27442d] px-2.5 py-1 text-[10.5px] font-bold text-[#95f0a1]">
                        {uk ? 'МАКС. РІВЕНЬ' : 'MAX LEVEL'}
                      </span>
                    )}
                  </div>

                  {/* Operation 1: Protest Propaganda */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-[#161c24] bg-[#3b4350] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-white">
                        {uk ? '1. Поширити протестну пропаганду' : '1. Spread Protest Propaganda'}
                      </div>
                      <div className="text-[10.5px] font-medium text-white/75">
                        {uk
                          ? 'Рівень 1+ · -15% довіри народу цілі · КД 12 дн.'
                          : 'Lv.1+ · -15% target public trust · 12d CD'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={propDisabled}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onEspionageAction?.(target.id, 'propaganda');
                      }}
                      className="cursor-pointer rounded-[8px] border border-[#161c24] bg-[#b57a2d] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {cdProp > 0 ? `${cdProp} дн.` : '8k $'}
                    </button>
                  </div>

                  {/* Operation 2: Factory Sabotage */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-[#161c24] bg-[#3b4350] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-white">
                        {uk ? '2. Саботаж на заводах' : '2. Factory Sabotage'}
                      </div>
                      <div className="text-[10.5px] font-medium text-white/75">
                        {uk
                          ? 'Рівень 2+ · -25% податки та -35% зброї на 20 дн. · КД 25 дн.'
                          : 'Lv.2+ · -25% taxes & -35% arms output for 20d · 25d CD'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={sabDisabled}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onEspionageAction?.(target.id, 'sabotage');
                      }}
                      className="cursor-pointer rounded-[8px] border border-[#161c24] bg-[#b55a2d] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {cdSab > 0 ? `${cdSab} дн.` : '16k $'}
                    </button>
                  </div>

                  {/* Operation 3: Incite Armed Separatism */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-[#b54545] bg-[#462d31] px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[12px] font-bold text-[#ffd0d0]">
                        {uk ? '3. Підбурити збройний сепаратизм' : '3. Incite Armed Separatism'}
                      </div>
                      <div className="text-[10.5px] font-medium text-[#f5bcbc]">
                        {uk
                          ? `Рівень 3 · Тільки якщо довіра < 35% (зараз: ${spyLevel >= 1 ? `${tTrust}%` : '???'}) · Нова держава в тилу!`
                          : `Lv.3 · Requires target trust < 35% (now: ${spyLevel >= 1 ? `${tTrust}%` : '???'}) · New rebel state!`}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={sepDisabled}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onEspionageAction?.(target.id, 'separatism');
                      }}
                      className="cursor-pointer rounded-[8px] border border-[#ff9b9b] bg-[#9c2b2b] px-2.5 py-1.5 text-[11px] font-bold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {cdSep > 0 ? `${cdSep} дн.` : '35k $'}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </PanelShell>
  );
}
