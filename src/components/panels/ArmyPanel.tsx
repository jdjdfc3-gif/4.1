import { Clock, Coins, Crosshair, FlaskConical, Gauge, Heart, Minus, Shield, Swords, Users } from 'lucide-react';
import type { Language } from '../../data/content';
import {
  AT_TRAIN_MANPOWER,
  AT_UPKEEP,
  computeDivisionStats,
  DIVISION_TRAIN_SECONDS,
  formatMoney,
  getAntiTankTechLevel,
  getHousingManpowerBreakdown,
  getInfantryTechLevel,
  getNextAntiTankCost,
  getNextInfantryCost,
  getNextTankCost,
  getTankTechLevel,
  IDEOLOGY_BUFFS,
  INFANTRY_TRAIN_MANPOWER,
  INFANTRY_UPKEEP,
  RESEARCH_TREE,
  TANK_TRAIN_MANPOWER,
  TANK_UPKEEP,
  type CountryEconomyState,
  type LandDivisionType,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';
import { UnitModelSvg } from '../UnitModelSvg';
import { PanelShell } from './PanelShell';

interface ArmyPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  onTrainInfantry: () => void;
  onDisbandInfantry: () => void;
  onTrainAntiTank: () => void;
  onDisbandAntiTank: () => void;
  onTrainTank: () => void;
  onDisbandTank: () => void;
  onOpenHousingTech: () => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

export function ArmyPanel({
  economy,
  language,
  soundEnabled,
  onTrainInfantry,
  onDisbandInfantry,
  onTrainAntiTank,
  onDisbandAntiTank,
  onTrainTank,
  onDisbandTank,
  onOpenHousingTech,
  onClose,
}: ArmyPanelProps) {
  const uk = language === 'uk';
  const totalTrainSpeedPct =
    economy.trainSpeedPct + IDEOLOGY_BUFFS[economy.ideology].trainSpeedPct;
  const effectiveTrainSec = Math.max(
    12,
    Math.round(DIVISION_TRAIN_SECONDS / (1 + totalTrainSpeedPct / 100))
  );

  const atCount = economy.atDivisions ?? 0;
  const totalDivisions = economy.divisions + atCount + economy.tankDivisions;
  const committedInf =
    economy.divisions + economy.trainingItems.filter((i) => i.type === 'infantry').length;
  const committedAt =
    atCount + economy.trainingItems.filter((i) => i.type === 'antitank').length;
  const committedTank =
    economy.tankDivisions + economy.trainingItems.filter((i) => i.type === 'tank').length;
  const nextInfantryCost = getNextInfantryCost(committedInf);
  const nextAtCost = getNextAntiTankCost(committedAt);
  const nextTankCost = getNextTankCost(committedTank);

  const infTechLv = getInfantryTechLevel(economy.completedTechs);
  const atTechLv = getAntiTankTechLevel(economy.completedTechs);
  const tankTechLv = getTankTechLevel(economy.completedTechs);

  const infStats = computeDivisionStats('infantry', economy.completedTechs);
  const atStats = computeDivisionStats('antitank', economy.completedTechs);
  const tankStats = computeDivisionStats('tank', economy.completedTechs);
  const housingInfo = getHousingManpowerBreakdown(economy);

  const canTrainInfantry =
    economy.treasury >= nextInfantryCost && economy.manpower >= INFANTRY_TRAIN_MANPOWER;
  const canTrainAt =
    atTechLv >= 1 && economy.treasury >= nextAtCost && economy.manpower >= AT_TRAIN_MANPOWER;
  const canTrainTank =
    tankTechLv >= 1 && economy.treasury >= nextTankCost && economy.manpower >= TANK_TRAIN_MANPOWER;

  const manpowerForMore = Math.floor(economy.manpower / INFANTRY_TRAIN_MANPOWER);
  const infantryUpkeep = economy.divisions * INFANTRY_UPKEEP;
  const atUpkeep = atCount * AT_UPKEEP;
  const tankUpkeep = economy.tankDivisions * TANK_UPKEEP;
  const wholeArmyUpkeep = infantryUpkeep + atUpkeep + tankUpkeep;

  const buffName = (id: string) =>
    RESEARCH_TREE.find((t) => t.id === id)?.name[language] ?? id;

  const formatDivLabel = (count: number) =>
    uk
      ? count === 1
        ? 'дивізія'
        : count >= 2 && count <= 4
          ? 'дивізії'
          : 'дивізій'
      : count === 1
        ? 'division'
        : 'divisions';

  const cards: Array<{
    type: LandDivisionType;
    title: string;
    subtitle: string;
    count: number;
    level: number;
    unlocked: boolean;
    lockLabel: string;
    stats: typeof infStats;
    cost: number;
    canTrain: boolean;
    bgClass: string;
    circleBg: string;
    onTrain: () => void;
    onDisband: () => void;
  }> = [
    {
      type: 'infantry',
      title: infStats.name[language],
      subtitle: uk
        ? `Тримає фронт і міста · Запаси: ${economy.infantryEquipmentStock.toFixed(1)}`
        : `Holds frontlines & cities · Supplies: ${economy.infantryEquipmentStock.toFixed(1)}`,
      count: economy.divisions,
      level: infTechLv,
      unlocked: true,
      lockLabel: '',
      stats: infStats,
      cost: nextInfantryCost,
      canTrain: canTrainInfantry,
      bgClass: 'from-[#5a6c4e]/94 to-[#6b7b59]/90',
      circleBg: 'bg-[#485a3e]',
      onTrain: onTrainInfantry,
      onDisband: onDisbandInfantry,
    },
    {
      type: 'antitank',
      title: atTechLv >= 1 ? atStats.name[language] : uk ? 'ПТ-дивізії' : 'Anti-Tank',
      subtitle:
        atTechLv >= 1
          ? uk
            ? `По танках: ~${((atStats.attack * (1 + atStats.vsTankBonusPct / 100))).toFixed(1)} урону (+${atStats.vsTankBonusPct}%)`
            : `Vs Tanks: ~${((atStats.attack * (1 + atStats.vsTankBonusPct / 100))).toFixed(1)} dmg (+${atStats.vsTankBonusPct}%)`
          : uk
            ? 'Потрібна технологія «РПГ / Базові ПТ» в Дослідженнях'
            : 'Requires RPG / Basic AT in Research',
      count: atCount,
      level: atTechLv,
      unlocked: atTechLv >= 1,
      lockLabel: uk ? 'Потрібні ПТ I' : 'Need AT I',
      stats: atStats,
      cost: nextAtCost,
      canTrain: canTrainAt,
      bgClass: 'from-[#645943]/94 to-[#75674c]/90',
      circleBg: 'bg-[#4d4534]',
      onTrain: onTrainAntiTank,
      onDisband: onDisbandAntiTank,
    },
    {
      type: 'tank',
      title: tankTechLv >= 1 ? tankStats.name[language] : uk ? 'Танки' : 'Tanks',
      subtitle:
        tankTechLv >= 1
          ? uk
            ? tankStats.urbanPenaltyReduction
              ? 'Ударний кулак · штраф у містах зменшено'
              : 'Ударний кулак · слабкіші в містах без підтримки'
            : tankStats.urbanPenaltyReduction
              ? 'Breakthrough · reduced urban penalty'
              : 'Breakthrough · weaker in cities without support'
          : uk
            ? 'Потрібна технологія «Базові танки» в Дослідженнях'
            : 'Requires Basic Tanks in Research',
      count: economy.tankDivisions,
      level: tankTechLv,
      unlocked: tankTechLv >= 1,
      lockLabel: uk ? 'Потрібен Танк I' : 'Need Tank I',
      stats: tankStats,
      cost: nextTankCost,
      canTrain: canTrainTank,
      bgClass: 'from-[#4d594b]/94 to-[#5e6a59]/90',
      circleBg: 'bg-[#3d473b]',
      onTrain: onTrainTank,
      onDisband: onDisbandTank,
    },
  ];

  return (
    <PanelShell
      title={uk ? 'Армія' : 'Army'}
      icon={<UnitModelSvg type="infantry" level={infTechLv} className="h-7 w-7" />}
      helpText={
        uk
          ? '3 класи: Піхота (фронт), ПТ (нищать танки), Танки (прорив). 11 моделей — нові моделі відкриваються основними рівнями досліджень.'
          : '3 classes: Infantry (frontline), Anti-Tank (counters tanks), Tanks (breakthrough). 11 unique models unlock across research tiers.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[1000px]"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_290px]">
        {/* Left Unit Cards + Active Training Queue */}
        <div className="space-y-3">
          {cards.map((c) => (
            <div
              key={c.type}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-[18px] border-2 border-[#161c24] bg-gradient-to-r ${c.bgClass} p-3.5 shadow-lg`}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={`flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full border-2 border-white/60 ${c.circleBg}`}
                >
                  <UnitModelSvg
                    type={c.type}
                    level={Math.max(1, c.level)}
                    className={`h-10 w-10 ${!c.unlocked ? 'opacity-45 grayscale' : ''}`}
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className="font-display text-xl leading-none font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {c.title}
                    </h3>
                    <span
                      className={`rounded-md border border-[#161c24] px-2 py-0.5 font-mono text-[11px] font-bold ${
                        c.unlocked
                          ? 'bg-[#3c6e47] text-[#c5ffd0]'
                          : 'bg-[#6e3a3a] text-[#ffc4c4]'
                      }`}
                    >
                      {c.unlocked
                        ? uk
                          ? `Мод. ${c.level}`
                          : `Lv. ${c.level}`
                        : uk
                          ? 'Заблоковано'
                          : 'Locked'}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-bold text-white tabular-nums">
                    <span className="inline-flex items-center gap-1" title={uk ? 'Атака' : 'Attack'}>
                      <Swords className="h-3.5 w-3.5 text-[#fca5a5]" /> {c.stats.attack.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1" title={uk ? 'Захист' : 'Defense'}>
                      <Shield className="h-3.5 w-3.5 text-[#93c5fd]" /> {c.stats.defense.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1" title={uk ? 'Швидкість' : 'Speed'}>
                      <Gauge className="h-3.5 w-3.5 text-[#fde047]" /> {c.stats.speed.toFixed(2)}
                    </span>
                    {c.stats.maxHp > 100 && (
                      <span className="inline-flex items-center gap-1 text-[#9bf5a2]" title="HP">
                        <Heart className="h-3.5 w-3.5" /> {c.stats.maxHp}
                      </span>
                    )}
                    {c.type === 'antitank' && c.unlocked && (
                      <span className="inline-flex items-center gap-1 text-[#fdba74]">
                        <Crosshair className="h-3.5 w-3.5" /> +{c.stats.vsTankBonusPct}%
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[#ffd580]">
                      <Clock className="h-3.5 w-3.5" /> {effectiveTrainSec}s
                    </span>
                  </div>

                  <div className="mt-1 text-[11.5px] font-bold text-white/88">{c.subtitle}</div>
                  {c.stats.activeBuffIds.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {c.stats.activeBuffIds.map((bid) => (
                        <span
                          key={bid}
                          className="rounded border border-[#161c24]/70 bg-[#2d4a35]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#a7f3d0]"
                        >
                          {buffName(bid)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <div
                  className="font-display text-lg font-bold text-white tabular-nums"
                  style={{ textShadow: OUTLINE }}
                >
                  {c.count} {formatDivLabel(c.count)}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={c.count <= 0}
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      c.onDisband();
                    }}
                    aria-label={`Disband ${c.type} division`}
                    className="flex h-[50px] w-[40px] cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#9c5a5a] to-[#6e3838] text-white shadow hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Minus className="h-5 w-5 stroke-[3]" />
                  </button>
                  <button
                    type="button"
                    disabled={!c.canTrain}
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      c.onTrain();
                    }}
                    className="flex min-h-[50px] cursor-pointer flex-col items-center justify-center rounded-[12px] border-2 border-[#161c24] bg-gradient-to-b from-[#6fa361] to-[#4b7540] px-3.5 text-white shadow hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    <span
                      className="font-display text-sm leading-none font-bold"
                      style={{ textShadow: OUTLINE }}
                    >
                      + {uk ? 'Сформувати' : 'Train'}
                    </span>
                    <span className="mt-1 flex items-center gap-1.5 font-mono text-[10.5px] font-bold">
                      {c.unlocked ? (
                        <>
                          <span className="inline-flex items-center gap-0.5 text-[#ffe169]">
                            <Coins className="h-3 w-3" /> -{formatMoney(c.cost)}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#ffd580]">
                            <Users className="h-3 w-3" /> -10k
                          </span>
                        </>
                      ) : (
                        <span className="text-[#ffcf9c]">{c.lockLabel}</span>
                      )}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Active Training Queue */}
          <div className="rounded-[16px] border-2 border-[#161c24] bg-[#3b424c]/92 p-3.5 shadow">
            <div className="mb-2 flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#ffe170]">
                <Clock className="h-3.5 w-3.5" />
                {uk ? 'Черга формування' : 'Training Queue'} ({economy.trainingItems.length})
              </span>
              <span className="text-white/75">
                {uk
                  ? `Базово ${DIVISION_TRAIN_SECONDS}с · зараз ${effectiveTrainSec}с`
                  : `Base ${DIVISION_TRAIN_SECONDS}s · current ${effectiveTrainSec}s`}
                {totalTrainSpeedPct > 0 && (
                  <span className="ml-1 text-[#8ef096]">(+{totalTrainSpeedPct}%)</span>
                )}
              </span>
            </div>

            {economy.trainingItems.length === 0 ? (
              <p className="text-xs font-medium text-white/65">
                {uk
                  ? 'Немає дивізій у підготовці. Натисніть «+ Сформувати», щоб почати вишкіл (10k людей).'
                  : 'No divisions training. Click "+ Train" to queue one (10k manpower).'}
              </p>
            ) : (
              <div className="space-y-2">
                {economy.trainingItems.map((item) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, ((item.totalSec - item.remainingSec) / item.totalSec) * 100)
                  );
                  const barColor =
                    item.type === 'tank'
                      ? 'bg-[#eab308]'
                      : item.type === 'antitank'
                        ? 'bg-[#f97316]'
                        : 'bg-[#65d65c]';
                  const itemLabel =
                    item.type === 'tank'
                      ? uk
                        ? 'Танкова дивізія'
                        : 'Tank Division'
                      : item.type === 'antitank'
                        ? uk
                          ? 'ПТ-дивізія'
                          : 'Anti-Tank Division'
                        : uk
                          ? 'Піхотна дивізія'
                          : 'Infantry Division';
                  return (
                    <div
                      key={item.id}
                      className="rounded-[10px] border border-[#161c24] bg-[#2e3540] p-2"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{itemLabel}</span>
                        <span className="font-mono text-[#ffe066] tabular-nums">
                          {Math.ceil(item.remainingSec)}s / {item.totalSec}s
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#1a2028]">
                        <div
                          className={`h-full transition-all duration-200 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Divisions & Housing-Only Manpower Panel */}
        <aside className="flex flex-col justify-between rounded-[18px] border-2 border-[#161c24] bg-[#454d58]/90 p-4 shadow-lg">
          <div>
            <div className="flex items-center justify-between">
              <h3
                className="font-display text-xl font-bold text-[#ffd45c]"
                style={{ textShadow: OUTLINE }}
              >
                {uk ? 'Дивізії' : 'Divisions'}
              </h3>
              <span
                className="font-display text-2xl font-bold text-white tabular-nums"
                style={{ textShadow: OUTLINE }}
              >
                {totalDivisions}
              </span>
            </div>

            <div className="mt-2 flex h-7 items-center justify-center rounded-full border-2 border-[#161c24] bg-[#6d9d57] px-2 text-[11px] font-bold text-white shadow-inner tabular-nums">
              {economy.divisions} {uk ? 'піх.' : 'inf.'} · {atCount} {uk ? 'ПТ' : 'AT'} ·{' '}
              {economy.tankDivisions} {uk ? 'танк.' : 'tnk.'}
            </div>

            <p className="mt-2 text-xs font-bold text-white/90">
              {uk
                ? `Резерву вистачає ще на ${manpowerForMore} (по 10k)`
                : `Manpower for ${manpowerForMore} more (10k each)`}
            </p>

            <dl className="mt-4 space-y-2 border-t border-white/15 pt-3 text-sm font-bold">
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'Піхота' : 'Infantry'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#ff9393] tabular-nums">
                  -{infantryUpkeep} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'ПТ-дивізії' : 'Anti-Tank'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#ff9393] tabular-nums">
                  -{atUpkeep} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-white/90">{uk ? 'Танки' : 'Tanks'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#ff9393] tabular-nums">
                  -{tankUpkeep} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-2">
                <dt className="text-white">{uk ? 'Уся армія' : 'Whole army'}</dt>
                <dd className="inline-flex items-center gap-1 text-[#ff9393] tabular-nums">
                  -{wholeArmyUpkeep} <Coins className="h-3.5 w-3.5 text-[#ffd43b]" />
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 rounded-[14px] border-2 border-[#161c24] bg-[#3b424c] p-3 text-center">
            <div
              className="mb-1 font-display text-base font-bold text-white"
              style={{ textShadow: OUTLINE }}
            >
              {uk ? 'Приріст населення' : 'Manpower Growth'}
            </div>
            <div
              className={`text-sm font-bold tabular-nums ${
                housingInfo.efficiencyPct >= 65 ? 'text-[#8ef096]' : 'text-[#ffd580]'
              }`}
            >
              +{housingInfo.effectiveDaily} {uk ? 'людей / день' : 'people / day'}
            </div>
            <div className="mt-1 mb-2.5 space-y-0.5 text-[10.5px] font-semibold text-white/80 tabular-nums">
              <div>
                {uk
                  ? `Житло рів. ${housingInfo.level} · База ${housingInfo.baseDaily}/д`
                  : `Housing Lv. ${housingInfo.level} · Base ${housingInfo.baseDaily}/d`}
              </div>
              <div className={housingInfo.efficiencyPct < 70 ? 'text-[#ffba7a]' : 'text-[#9ee0a5]'}>
                {uk
                  ? `Ефективність без житла: ${housingInfo.efficiencyPct}% (${housingInfo.decayedBase}/д)`
                  : `Un-upgraded efficiency: ${housingInfo.efficiencyPct}% (${housingInfo.decayedBase}/d)`}
              </div>
              {housingInfo.lawBonus > 0 && (
                <div className="text-[#8ad8ff]">
                  {uk
                    ? `Бонус законів/фокусів: +${housingInfo.lawBonus}/д (+${housingInfo.lawBuffPct}%)`
                    : `Laws/Focus bonus: +${housingInfo.lawBonus}/d (+${housingInfo.lawBuffPct}%)`}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                onOpenHousingTech();
              }}
              className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] border-2 border-[#161c24] bg-gradient-to-b from-[#6e8ea8] to-[#4c677d] px-3 text-xs font-bold text-white shadow hover:brightness-110 active:translate-y-px"
            >
              <FlaskConical className="h-4 w-4 text-[#79d7ff]" />
              <span>{uk ? 'Прокачати житло' : 'Upgrade Housing Tech'}</span>
            </button>
            <p className="mt-1.5 text-[10.5px] font-semibold leading-snug text-white/75">
              {uk
                ? 'Без прокачки житла приріст падає все нижче. Новий рівень скидає спад.'
                : 'Without Housing upgrades, gain decays. Each level resets decay.'}
            </p>
          </div>
        </aside>
      </div>
    </PanelShell>
  );
}
