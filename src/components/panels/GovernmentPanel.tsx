import { useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Flag,
  FlaskConical,
  Globe,
  Landmark,
  Lock,
  Scale,
  ScrollText,
  Shield,
  Sparkles,
  Undo2,
  Vote,
} from 'lucide-react';
import type { Language } from '../../data/content';
import {
  findConflictingActivePolicy,
  FOCUS_TREES_BY_IDEOLOGY,
  FORMABLES,
  IDEOLOGY_BUFFS,
  IDEOLOGY_CHANGE_COST_MONEY,
  IDEOLOGY_CHANGE_COST_PP,
  IDEOLOGY_LABELS,
  LAW_REPEAL_TRUST_PENALTY,
  MAX_ACTIVE_LAWS,
  MAX_FOCUS_CHOICES,
  POLICIES_BY_IDEOLOGY,
  POLICY_CATEGORY_LABELS,
  type CountryEconomyState,
  type FocusNode,
  type IdeologyId,
  type PolicyItem,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';
import { CountryFlag } from '../CountryFlag';
import {
  evaluateFormableProgress,
  FORMABLE_NATIONS_40,
  FORMABLE_REGION_LABELS,
  type FormableNationDef,
  type FormableRegionGroup,
} from '../../data/formablesData';
import type { GeneratedVoronoiWorld } from '../../map/provinceGenerator';
import { PanelShell } from './PanelShell';

interface GovernmentPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  initialTab?: GovTab;
  world?: GeneratedVoronoiWorld | null;
  playerCountryId?: string | null;
  onFormNation?: (formable: FormableNationDef) => void;
  onSelectFocus: (focus: FocusNode) => void;
  onChangeIdeology: (ideology: IdeologyId) => void;
  onTogglePolicy: (policy: PolicyItem) => void;
  onRepealPolicy: (policy: PolicyItem) => void;
  onClose: () => void;
}

type GovTab = 'focuses' | 'formables' | 'policies';

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

const TONE_CLASS: Record<FocusNode['effects'][number]['tone'], string> = {
  gold: 'text-[#ffe066]',
  green: 'text-[#8ef096]',
  blue: 'text-[#8cc8ff]',
  red: 'text-[#ff8f8f]',
  amber: 'text-[#ffba69]',
};

const BRANCH_HEADERS = [
  { en: 'Politics', uk: 'Політика', Icon: Vote, color: 'text-[#ffe066]' },
  { en: 'Economy', uk: 'Економіка', Icon: Coins, color: 'text-[#8ef096]' },
  { en: 'Military', uk: 'Армія', Icon: Shield, color: 'text-[#fca5a5]' },
  { en: 'Science', uk: 'Наука', Icon: FlaskConical, color: 'text-[#8cc8ff]' },
  { en: 'Influence', uk: 'Вплив', Icon: Globe, color: 'text-[#ffba69]' },
] as const;

export function GovernmentPanel({
  economy,
  language,
  soundEnabled,
  initialTab = 'focuses',
  world = null,
  playerCountryId = null,
  onFormNation,
  onSelectFocus,
  onChangeIdeology,
  onTogglePolicy,
  onRepealPolicy,
  onClose,
}: GovernmentPanelProps) {
  const [tab, setTab] = useState<GovTab>(initialTab);
  const [formableRegion, setFormableRegion] = useState<FormableRegionGroup | 'all'>('all');
  const uk = language === 'uk';

  const completed = new Set(economy.completedFocuses);
  const activeFocus = economy.activeFocus ?? null;
  const chosenFocusCount = economy.completedFocuses.length + (activeFocus ? 1 : 0);
  const focusLimitReached = chosenFocusCount >= MAX_FOCUS_CHOICES;
  const isFocusResearching = Boolean(activeFocus);
  const activeLawCount = economy.activePolicies.length;
  const lawLimitReached = activeLawCount >= MAX_ACTIVE_LAWS;

  const ideologyFocuses = FOCUS_TREES_BY_IDEOLOGY[economy.ideology];
  const ideologyPolicies = POLICIES_BY_IDEOLOGY[economy.ideology];
  const ideologyBuff = IDEOLOGY_BUFFS[economy.ideology];
  const canAffordIdeologyChange =
    economy.treasury >= IDEOLOGY_CHANGE_COST_MONEY &&
    economy.politicalPower >= IDEOLOGY_CHANGE_COST_PP;
  const rows: Array<0 | 1 | 2 | 3> = [0, 1, 2, 3];

  return (
    <PanelShell
      title={uk ? 'Уряд' : 'Government'}
      icon={<Landmark className="h-6 w-6 text-white" />}
      helpText={
        uk
          ? 'Можна мати максимум 2 активні закони одночасно та обрати не більше 2 національних фокусів за матч. Кожен закон — це компроміс із плюсом і мінусом.'
          : 'You can keep at most 2 active laws at once and choose at most 2 national focuses per match. Every law is a two-sided trade-off.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[1140px]"
    >
      {/* Top Tabs + 8-Ideology Dropdown */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['focuses', `${uk ? 'Фокуси' : 'Focuses'} (${chosenFocusCount}/${MAX_FOCUS_CHOICES})`, Landmark],
              ['formables', `${uk ? 'Об’єднання' : 'Formables'} (${FORMABLE_NATIONS_40.length})`, Flag],
              ['policies', `${uk ? 'Закони' : 'Policies'} (${activeLawCount}/${MAX_ACTIVE_LAWS})`, ScrollText],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setTab(id);
              }}
              className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-[14px] border-2 px-4 text-sm font-bold shadow transition-all ${
                tab === id
                  ? 'border-[#161c24] bg-gradient-to-b from-[#9ea8b6] to-[#747e8c] text-white'
                  : 'border-[#161c24]/80 bg-gradient-to-b from-[#78818e] to-[#565f6d] text-white/85 hover:brightness-105'
              }`}
              style={{ textShadow: OUTLINE }}
            >
              <Icon className="h-4 w-4 text-[#ffd45c]" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-[14px] border-2 px-3 shadow ${
              canAffordIdeologyChange
                ? 'border-[#161c24] bg-gradient-to-b from-[#858e9d] to-[#5c6573]'
                : 'border-[#c45b5b]/70 bg-gradient-to-b from-[#5c484c] to-[#433338]'
            }`}
            title={
              uk
                ? `Зміна ідеології коштує ${IDEOLOGY_CHANGE_COST_MONEY.toLocaleString('uk-UA')} $ і ${IDEOLOGY_CHANGE_COST_PP} ПВ`
                : `Switching ideology costs $${IDEOLOGY_CHANGE_COST_MONEY.toLocaleString('en-US')} and ${IDEOLOGY_CHANGE_COST_PP} PP`
            }
          >
            <Scale className="h-4 w-4 text-[#8cc8ff]" />
            <select
              value={economy.ideology}
              onChange={(e) => {
                playSubtleClick(soundEnabled);
                onChangeIdeology(e.target.value as IdeologyId);
              }}
              className="cursor-pointer bg-transparent text-sm font-bold text-white focus:outline-none"
            >
              {(Object.keys(IDEOLOGY_LABELS) as IdeologyId[]).map((id) => (
                <option key={id} value={id} className="bg-[#38414e] text-white">
                  {IDEOLOGY_LABELS[id][language]}
                  {id !== economy.ideology
                    ? ` (35k$ · ${IDEOLOGY_CHANGE_COST_PP}${uk ? ' ПВ' : ' PP'})`
                    : ''}
                </option>
              ))}
            </select>
          </label>
          <span
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[10px] border px-2.5 text-[11px] font-bold tabular-nums ${
              canAffordIdeologyChange
                ? 'border-[#ffd45c]/45 bg-[#2f3744] text-[#ffe170]'
                : 'border-[#ff7b7b]/60 bg-[#472527] text-[#ffb4b4]'
            }`}
          >
            <span>{uk ? 'Зміна курсу:' : 'Shift cost:'}</span>
            <span>35 000 $</span>
            <span>·</span>
            <span>
              {IDEOLOGY_CHANGE_COST_PP} {uk ? 'ПВ' : 'PP'}
            </span>
          </span>
        </div>
      </div>

      {/* Active Ideology Passive Buff Banner + Protection Shield Notice */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#ffd45c]/50 bg-[#3a4350]/85 px-3.5 py-2 text-xs font-bold">
        <span className="inline-flex items-center gap-1.5 text-[#ffe170]">
          <Sparkles className="h-3.5 w-3.5" />
          {IDEOLOGY_LABELS[economy.ideology][language]}:
          <span className="ml-1 text-[#9bf5a2]">{ideologyBuff.summary[language]}</span>
        </span>
        {economy.protectionDaysLeft > 0 && (
          <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#79d7ff]/60 bg-[#23435c]/80 px-2.5 py-0.5 text-[#9ee3ff]">
            <Shield className="h-3.5 w-3.5" />
            {uk
              ? `Захист міні-держави: ${economy.protectionDaysLeft} дн.`
              : `Micro-state Shield: ${economy.protectionDaysLeft}d`}
          </span>
        )}
      </div>

      {/* Tab Body */}
      {tab === 'focuses' && (
        <div className="space-y-2.5">
          {/* Focus limit & researching status header */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#161c24] bg-[#2e3540]/95 px-3.5 py-2 text-xs font-bold">
            <span className="inline-flex items-center gap-2 text-white">
              <Landmark className="h-4 w-4 text-[#ffd45c]" />
              <span>
                {uk ? 'Вибрані фокуси' : 'Selected focuses'}:{' '}
                <span className={focusLimitReached ? 'text-[#ff9c9c]' : 'text-[#ffe170]'}>
                  {chosenFocusCount} / {MAX_FOCUS_CHOICES}
                </span>
              </span>
            </span>
            {isFocusResearching && activeFocus ? (
              <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#6cb8ff]/70 bg-[#1f3b58] px-2.5 py-0.5 text-[#a9d6ff]">
                <Clock className="h-3.5 w-3.5 animate-pulse" />
                {uk
                  ? `Вивчається фокус (${activeFocus.daysLeft} дн. залишилось) — інші заблоковані`
                  : `Researching focus (${activeFocus.daysLeft}d left) — others locked`}
              </span>
            ) : focusLimitReached ? (
              <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#e06d6d]/70 bg-[#4c2424] px-2.5 py-0.5 text-[#ffb4b4]">
                <Lock className="h-3.5 w-3.5" />
                {uk
                  ? `Досягнуто ліміт: ${MAX_FOCUS_CHOICES}/${MAX_FOCUS_CHOICES} фокусів на матч`
                  : `Limit reached: ${MAX_FOCUS_CHOICES}/${MAX_FOCUS_CHOICES} focuses per match`}
              </span>
            ) : (
              <span className="text-white/75">
                {uk
                  ? 'Оберіть стратегічний напрям уважно: лише 2 фокуси за весь матч.'
                  : 'Choose wisely: only 2 focuses can be taken per match.'}
              </span>
            )}
          </div>

          {/* Branch Column Headers */}
          <div className="hidden grid-cols-5 gap-2 lg:grid">
            {BRANCH_HEADERS.map((b) => (
              <div
                key={b.en}
                className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#161c24] bg-[#303742]/90 py-1.5 text-xs font-bold text-white"
              >
                <b.Icon className={`h-3.5 w-3.5 ${b.color}`} />
                <span>{b[language]}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            {rows.map((rowIdx) => {
              const rowNodes = ideologyFocuses
                .filter((n) => n.row === rowIdx)
                .sort((a, b) => a.col - b.col);
              return (
                <div key={rowIdx} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {rowNodes.map((node) => {
                    const done = completed.has(node.id);
                    const isActive = activeFocus?.id === node.id;
                    const reqMet = !node.requires || completed.has(node.requires);
                    const affordable = economy.politicalPower >= node.cost;
                    const blockedByResearch = !done && !isActive && isFocusResearching;
                    const blockedByLimit = !done && !isActive && focusLimitReached;
                    const canTake =
                      !done && !isActive && !blockedByResearch && !blockedByLimit && reqMet && affordable;
                    const progressPct =
                      isActive && activeFocus && activeFocus.totalDays > 0
                        ? Math.max(0, Math.min(100, Math.round(((activeFocus.totalDays - activeFocus.daysLeft) / activeFocus.totalDays) * 100)))
                        : 0;
                    const hint = blockedByResearch
                      ? uk
                        ? 'Зараз вивчається інший фокус. Дочекайтесь завершення.'
                        : 'Another focus is currently being researched.'
                      : blockedByLimit
                        ? uk
                          ? `Досягнуто ліміт: ${MAX_FOCUS_CHOICES}/${MAX_FOCUS_CHOICES} фокусів на матч.`
                          : `Limit reached: ${MAX_FOCUS_CHOICES}/${MAX_FOCUS_CHOICES} focuses per match.`
                        : undefined;

                    return (
                      <button
                        key={node.id}
                        type="button"
                        disabled={!canTake}
                        title={hint}
                        onClick={() => {
                          if (!canTake) return;
                          playSubtleClick(soundEnabled);
                          onSelectFocus(node);
                        }}
                        className={`flex min-h-[126px] w-full flex-col items-center justify-between rounded-[14px] border-2 p-2.5 text-center transition-all ${
                          done
                            ? 'cursor-default border-[#78df82] bg-[#455c49]/90 shadow-[0_0_0_1px_rgba(120,223,130,0.35)]'
                            : isActive
                              ? 'cursor-default border-[#6cb8ff] bg-[#2a4562]/92 shadow-[0_0_14px_rgba(108,184,255,0.35)]'
                              : canTake
                                ? 'cursor-pointer border-[#ffd45c] bg-[#49515d]/92 shadow-[0_4px_10px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 hover:bg-[#555f6e]'
                                : 'cursor-not-allowed border-[#181f29] bg-[#3f4651]/75 opacity-60'
                        }`}
                      >
                        <div
                          className="font-display text-[14px] leading-tight font-bold text-white"
                          style={{ textShadow: OUTLINE }}
                        >
                          {node.title[language]}
                        </div>

                        <div className="my-1.5 space-y-0.5 text-[11px] leading-snug font-bold">
                          {node.effects.map((ef, i) => (
                            <div
                              key={i}
                              className={TONE_CLASS[ef.tone]}
                              style={{ textShadow: '0 1px 2px rgba(0,0,0,0.85)' }}
                            >
                              {ef.label[language]}
                            </div>
                          ))}
                        </div>

                        {isActive && activeFocus ? (
                          <div className="w-full space-y-1">
                            <div className="h-2 w-full overflow-hidden rounded-full border border-[#161c24] bg-[#1e2733]">
                              <div
                                className="h-full bg-gradient-to-r from-[#58a6ff] to-[#8cc8ff] transition-all"
                                style={{ width: `${progressPct}%` }}
                              />
                            </div>
                            <div className="inline-flex items-center justify-center gap-1 text-[10.5px] font-bold text-[#a9d6ff]">
                              <Clock className="h-3 w-3" />
                              <span>{uk ? `Вивчається · ${activeFocus.daysLeft} дн.` : `Researching · ${activeFocus.daysLeft}d`}</span>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`inline-flex min-w-[68px] items-center justify-center gap-1 rounded-[8px] border-2 px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                              done
                                ? 'border-[#78df82] bg-[#2e4232] text-[#9bf5a2]'
                                : blockedByLimit || blockedByResearch
                                  ? 'border-[#161c24] bg-[#2b313a] text-white/60'
                                  : 'border-[#161c24] bg-[#2d343e] text-white'
                            }`}
                          >
                            {done ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>{uk ? 'Готово' : 'Done'}</span>
                              </>
                            ) : blockedByLimit || blockedByResearch ? (
                              <>
                                <Lock className="h-3 w-3" />
                                <span>{uk ? 'Закрито' : 'Locked'}</span>
                              </>
                            ) : (
                              <>
                                <span>{node.cost}</span>
                                <Landmark className="h-3 w-3 text-[#dce4f0]" />
                              </>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'formables' && (
        <div className="space-y-3">
          {/* Region Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'europe', 'mideast', 'asia', 'africa', 'americas'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  setFormableRegion(grp);
                }}
                className={`cursor-pointer rounded-[9px] border-2 px-3 py-1.5 text-[11.5px] font-bold transition-all ${
                  formableRegion === grp
                    ? 'border-[#ffd45c] bg-[#4c5b70] text-[#ffe899]'
                    : 'border-[#161c24] bg-[#363f4c]/90 text-white/80 hover:brightness-110'
                }`}
              >
                {FORMABLE_REGION_LABELS[grp][language]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FORMABLE_NATIONS_40.filter(
              (f) => formableRegion === 'all' || f.regionGroup === formableRegion
            ).map((f) => {
              const formedIds = economy.formedNationIds ?? [];
              const alreadyFormed = formedIds.includes(f.id);
              const progress =
                world && playerCountryId
                  ? evaluateFormableProgress(f, world, playerCountryId)
                  : {
                      controlledCodes: [],
                      missingCodes: f.requiredCodes,
                      count: 0,
                      total: f.requiredCodes.length,
                      ready: false,
                    };
              const canForm = !alreadyFormed && progress.ready && !!onFormNation;
              const pct =
                progress.total > 0
                  ? Math.round((progress.count / progress.total) * 100)
                  : 0;

              return (
                <div
                  key={f.id}
                  className={`flex flex-col justify-between rounded-[14px] border-2 p-3.5 shadow transition-colors ${
                    alreadyFormed
                      ? 'border-[#78df82] bg-[#324a38]/92'
                      : canForm
                        ? 'border-[#ffd45c] bg-[#4a4835]/92 shadow-[0_0_16px_rgba(255,212,92,0.28)]'
                        : 'border-[#161c24] bg-[#49515d]/88'
                  }`}
                >
                  <div>
                    <div className="flex items-start gap-2.5">
                      <CountryFlag
                        code={f.requiredCodes[0]}
                        fallbackColor={f.mapColor}
                        formableFlag={f.flag}
                        className="mt-0.5 h-7 w-11 shrink-0 rounded-[5px]"
                      />
                      <div className="min-w-0 flex-1">
                        <h3
                          className="font-display text-[16px] leading-tight font-bold text-[#ffe170]"
                          style={{ textShadow: OUTLINE }}
                        >
                          {f.title[language]}
                        </h3>
                        <p className="mt-0.5 text-[10.5px] font-bold text-[#8ef096]">
                          {f.reward[language]}
                        </p>
                      </div>
                    </div>

                    {/* Conquer checklist chips */}
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {f.requiredCodes.map((code, idx) => {
                        const owned = progress.controlledCodes.includes(code);
                        const label = f.requiredLabels[language][idx] ?? code;
                        return (
                          <span
                            key={`${f.id}_${code}`}
                            className={`inline-flex items-center gap-1 rounded-[5px] border px-1.5 py-[2px] text-[10px] font-bold ${
                              owned || alreadyFormed
                                ? 'border-[#5ec96b]/80 bg-[#1f3b25] text-[#9bf5a2]'
                                : 'border-[#1a2029] bg-[#2e3540] text-white/75'
                            }`}
                          >
                            {(owned || alreadyFormed) && <Check className="h-2.5 w-2.5" />}
                            {label}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-[#161c24] bg-[#202630]">
                        <div
                          className={`h-full transition-all ${
                            alreadyFormed || progress.ready ? 'bg-[#78df82]' : 'bg-[#ffd45c]'
                          }`}
                          style={{ width: `${alreadyFormed ? 100 : pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10.5px] font-bold text-white/85 tabular-nums">
                        {alreadyFormed ? progress.total : progress.count}/{progress.total}
                      </span>
                    </div>

                    {alreadyFormed ? (
                      <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-[9px] border border-[#78df82] bg-[#253b2a] py-1.5 text-xs font-bold text-[#9bf5a2]">
                        <Check className="h-3.5 w-3.5" />
                        <span>{uk ? 'Сформовано' : 'Formed'}</span>
                      </div>
                    ) : canForm ? (
                      <button
                        type="button"
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onFormNation?.(f);
                        }}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border-2 border-[#161c24] bg-gradient-to-b from-[#e6bf52] to-[#b58722] py-1.5 text-xs font-bold text-[#141920] shadow hover:brightness-110"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>{uk ? 'Сформувати державу' : 'Form Nation'}</span>
                      </button>
                    ) : (
                      <div className="inline-flex w-full items-center justify-center gap-1 rounded-[9px] border border-[#161c24] bg-[#303844] py-1.5 text-[11px] font-bold text-white/60">
                        <Lock className="h-3 w-3" />
                        <span>
                          {uk
                            ? `Завоювати ще ${progress.total - progress.count}`
                            : `Conquer ${progress.total - progress.count} more`}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'policies' && (
        <div className="space-y-3">
          {/* Active laws counter & secession warning */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#161c24] bg-[#2e3540]/95 px-3.5 py-2 text-xs font-bold">
            <span className="inline-flex items-center gap-2 text-white">
              <ScrollText className="h-4 w-4 text-[#ffd45c]" />
              <span>
                {uk ? 'Активні закони' : 'Active laws'}:{' '}
                <span className={lawLimitReached ? 'text-[#ff9c9c]' : 'text-[#8ef096]'}>
                  {activeLawCount} / {MAX_ACTIVE_LAWS}
                </span>
              </span>
            </span>
            {lawLimitReached ? (
              <span className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#e0a24c]/70 bg-[#4a361a] px-2.5 py-0.5 text-[#ffdca2]">
                <Lock className="h-3.5 w-3.5" />
                {uk
                  ? `Досягнуто ліміт: ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS} законів. Скасуйте один з активних законів, щоб прийняти новий`
                  : `Limit reached: ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS} laws. Repeal an active law to enact a new one`}
              </span>
            ) : (
              <span className="text-white/75">
                {uk
                  ? 'Кожен закон — компроміс (+ і −). При падінні довіри нижче 25% спалахне розкол країни!'
                  : 'Every law is a trade-off (+ and −). Dropping Public Trust below 25% triggers secession!'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ideologyPolicies.map((pol) => {
              const active = economy.activePolicies.includes(pol.id);
              const affordable = economy.politicalPower >= pol.cost;
              const blockedByLimit = !active && lawLimitReached;
              const conflict = !active
                ? findConflictingActivePolicy(economy.activePolicies, pol, economy.ideology)
                : null;
              const canEnact = !active && !blockedByLimit && !conflict && affordable;
              const categoryLabel = pol.category ? POLICY_CATEGORY_LABELS[pol.category][language] : null;
              const limitTooltip = conflict
                ? uk
                  ? `Взаємовиключний із: «${conflict.title.uk}»`
                  : `Mutually exclusive with: "${conflict.title.en}"`
                : blockedByLimit
                  ? uk
                    ? `Досягнуто ліміт: ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS} законів. Скасуйте один з активних законів, щоб прийняти новий`
                    : `Limit reached: ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS} laws. Repeal an active law to enact a new one`
                  : undefined;

              return (
                <div
                  key={pol.id}
                  className={`flex flex-col justify-between rounded-[14px] border-2 p-3.5 shadow transition-colors ${
                    active
                      ? 'border-[#78df82] bg-[#364d3b]/92 shadow-[0_0_0_1px_rgba(120,223,130,0.3)]'
                      : conflict || blockedByLimit
                        ? 'border-[#161c24] bg-[#3c424d]/80 opacity-80'
                        : 'border-[#161c24] bg-[#49515d]/90'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        {categoryLabel && (
                          <span className="mb-1 inline-block rounded bg-[#232a34] px-1.5 py-[1px] text-[9.5px] font-bold tracking-wide text-[#c7d2e0] uppercase">
                            {categoryLabel}
                          </span>
                        )}
                        <h3
                          className="font-display text-[15px] leading-tight font-bold text-white"
                          style={{ textShadow: OUTLINE }}
                        >
                          {pol.title[language]}
                        </h3>
                      </div>
                      {active && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#78df82]/80 bg-[#253b2a] px-1.5 py-0.5 text-[10px] font-bold text-[#9bf5a2]">
                          <Check className="h-3 w-3" />
                          {uk ? 'Активний' : 'Active'}
                        </span>
                      )}
                    </div>

                    {/* Two-sided trade-off indicators: ALWAYS show green (+) and red (-) */}
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-start gap-1.5 rounded-[7px] border border-[#4f9f5b]/70 bg-[#1f3b25]/90 px-2 py-1 text-[11px] font-bold text-[#8ef096]">
                        <span className="shrink-0 font-extrabold text-[#6df07b]">+</span>
                        <span>{pol.buffLabel[language]}</span>
                      </div>
                      <div className="flex items-start gap-1.5 rounded-[7px] border border-[#c44f4f]/75 bg-[#3f1c1e]/90 px-2 py-1 text-[11px] font-bold text-[#ff9b9b]">
                        <span className="shrink-0 font-extrabold text-[#ff6b6b]">−</span>
                        <span>{pol.debuffLabel[language]}</span>
                      </div>
                    </div>

                    {conflict && (
                      <div className="mt-2 rounded-[6px] border border-[#e0a24c]/60 bg-[#4a361a]/90 px-2 py-1 text-[10.5px] font-bold text-[#ffdca2]">
                        {uk
                          ? `Конфлікт категорії з: «${conflict.title.uk}»`
                          : `Conflicts with: "${conflict.title.en}"`}
                      </div>
                    )}

                    <p className="mt-2 text-[11px] font-medium leading-snug text-white/80">
                      {pol.desc[language]}
                    </p>
                  </div>

                  {active ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onRepealPolicy(pol);
                      }}
                      className="mt-3 inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border-2 border-[#c95959] bg-gradient-to-b from-[#7a3335] to-[#572224] px-3 text-xs font-bold text-[#ffd8d8] hover:brightness-110"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      <span>
                        {uk
                          ? `Скасувати закон (-${LAW_REPEAL_TRUST_PENALTY}% довіри)`
                          : `Repeal law (-${LAW_REPEAL_TRUST_PENALTY}% trust)`}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canEnact}
                      title={limitTooltip}
                      onClick={() => {
                        if (!canEnact) return;
                        playSubtleClick(soundEnabled);
                        onTogglePolicy(pol);
                      }}
                      className={`mt-3 inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-[9px] border-2 px-3 text-xs font-bold ${
                        canEnact
                          ? 'cursor-pointer border-[#161c24] bg-gradient-to-b from-[#8b98ad] to-[#626f82] text-white hover:brightness-110'
                          : 'cursor-not-allowed border-[#161c24] bg-[#363d48] text-white/55'
                      }`}
                    >
                      {conflict ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>{uk ? 'Взаємовиключний' : 'Exclusive'}</span>
                        </>
                      ) : blockedByLimit ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          <span>
                            {uk ? `Ліміт ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS}` : `Limit ${MAX_ACTIVE_LAWS}/${MAX_ACTIVE_LAWS}`}
                          </span>
                        </>
                      ) : (
                        <>
                          <span>{uk ? 'Прийняти' : 'Enact'}</span>
                          <span>· {pol.cost}</span>
                          <Landmark className="h-3 w-3" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </PanelShell>
  );
}
