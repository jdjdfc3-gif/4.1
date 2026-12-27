import { useMemo, useState } from 'react';
import {
  Anchor,
  Bomb,
  Cog,
  Crosshair,
  Factory,
  FlaskConical,
  HeartPulse,
  Home,
  KeyRound,
  Lock,
  Microscope,
  Plane,
  Radiation,
  Radio,
  Rocket,
  Shield,
  Ship,
  Sparkles,
  Swords,
  Target,
  Wrench,
  Check,
} from 'lucide-react';
import type { Language } from '../../data/content';
import {
  formatCompact,
  RESEARCH_TREE,
  type CountryEconomyState,
  type ResearchBranch,
  type TechNode,
} from '../../data/strategyData';
import { playSubtleClick } from '../../utils/sound';
import { UnitModelSvg } from '../UnitModelSvg';
import { DroneModelSvg } from '../DroneModelSvg';
import { PanelShell } from './PanelShell';

const MODEL_TECH_PREVIEW: Record<string, { type: 'infantry' | 'antitank' | 'tank'; level: number }> = {
  army_inf_1: { type: 'infantry', level: 1 },
  army_inf_2: { type: 'infantry', level: 2 },
  army_inf_3: { type: 'infantry', level: 3 },
  army_inf_4: { type: 'infantry', level: 4 },
  army_at_1: { type: 'antitank', level: 1 },
  army_at_2: { type: 'antitank', level: 2 },
  army_at_3: { type: 'antitank', level: 3 },
  army_tank_1: { type: 'tank', level: 1 },
  army_tank_2: { type: 'tank', level: 2 },
  army_tank_3: { type: 'tank', level: 3 },
  army_tank_4: { type: 'tank', level: 4 },
};

const DRONE_TECH_PREVIEW: Record<string, { type: 'fpv' | 'interceptor' | 'bomber'; level: number }> = {
  air_fpv_1: { type: 'fpv', level: 1 },
  air_fpv_2: { type: 'fpv', level: 2 },
  air_fpv_3: { type: 'fpv', level: 3 },
  air_int_1: { type: 'interceptor', level: 1 },
  air_int_2: { type: 'interceptor', level: 2 },
  air_int_3: { type: 'interceptor', level: 3 },
  air_ewb_1: { type: 'bomber', level: 1 },
  air_ewb_2: { type: 'bomber', level: 2 },
  air_ewb_3: { type: 'bomber', level: 3 },
};

interface ResearchPanelProps {
  economy: CountryEconomyState;
  language: Language;
  soundEnabled: boolean;
  initialBranch?: ResearchBranch;
  adminInstantResearch?: boolean;
  onStartResearch: (tech: TechNode) => void;
  onUnlockLab: () => void;
  onCancelLab: (labId: number) => void;
  onClose: () => void;
}

const OUTLINE =
  '0 1px 0 #141a22, 0 -1px 0 #141a22, 1px 0 0 #141a22, -1px 0 0 #141a22, 0 2px 3px rgba(0,0,0,0.6)';

const ROW_TINTS = [
  'bg-[#8f7948]/42',
  'bg-[#7c533c]/44',
  'bg-[#4b6b88]/44',
  'bg-[#4a7459]/44',
  'bg-[#3e6b6f]/44',
  'bg-[#5e5178]/44',
  'bg-[#545f6f]/44',
];

function TechIcon({ iconKey, className }: { iconKey: TechNode['iconKey']; className?: string }) {
  switch (iconKey) {
    case 'house':
      return <Home className={className} />;
    case 'bunker':
      return <Shield className={className} />;
    case 'coast':
      return <Anchor className={className} />;
    case 'medical':
      return <HeartPulse className={className} />;
    case 'factory':
      return <Factory className={className} />;
    case 'intel':
      return <KeyRound className={className} />;
    case 'at':
      return <Target className={className} />;
    case 'support':
      return <Wrench className={className} />;
    case 'assault':
      return <Swords className={className} />;
    case 'infantry':
      return <Sparkles className={className} />;
    case 'armor':
      return <Shield className={className} />;
    case 'tank':
      return <Crosshair className={className} />;
    case 'turret':
      return <Target className={className} />;
    case 'shipyard':
      return <Anchor className={className} />;
    case 'transport':
    case 'destroyer':
    case 'sub':
    case 'battleship':
    case 'carrier':
      return <Ship className={className} />;
    case 'airfield':
      return <Plane className={className} />;
    case 'fighter':
    case 'cas':
      return <Plane className={className} />;
    case 'bomber':
      return <Bomb className={className} />;
    case 'nuclear':
      return <Radiation className={className} />;
    case 'aa':
      return <Target className={className} />;
    case 'missile':
      return <Rocket className={className} />;
    case 'drone':
      return <Cog className={className} />;
    case 'launcher':
      return <Radio className={className} />;
  }
}

export function ResearchPanel({
  economy,
  language,
  soundEnabled,
  initialBranch = 'industry',
  adminInstantResearch = false,
  onStartResearch,
  onUnlockLab,
  onCancelLab,
  onClose,
}: ResearchPanelProps) {
  const [branch, setBranch] = useState<ResearchBranch>(initialBranch);
  const uk = language === 'uk';

  const completed = useMemo(() => new Set(economy.completedTechs), [economy.completedTechs]);
  const activeTechIds = useMemo(
    () => new Set(economy.labs.map((l) => l.techId).filter(Boolean) as string[]),
    [economy.labs]
  );

  const branchCounts = useMemo(() => {
    const branches: ResearchBranch[] = ['army', 'industry', 'navy', 'airforce'];
    return branches.reduce(
      (acc, b) => {
        const items = RESEARCH_TREE.filter((t) => t.branch === b);
        const done = items.filter((t) => completed.has(t.id)).length;
        acc[b] = { done, total: items.length };
        return acc;
      },
      {} as Record<ResearchBranch, { done: number; total: number }>
    );
  }, [completed]);

  const rows = useMemo(() => {
    const branchTechs = RESEARCH_TREE.filter((t) => t.branch === branch);
    const map = new Map<string, { label: { en: string; uk: string }; items: TechNode[] }>();
    for (const t of branchTechs) {
      const entry = map.get(t.row) ?? { label: t.rowLabel, items: [] };
      entry.items.push(t);
      map.set(t.row, entry);
    }
    return [...map.entries()];
  }, [branch]);

  const hasFreeLab = economy.labs.some((l) => !l.locked && !l.techId);

  const tabs: Array<{ id: ResearchBranch; label: string; Icon: typeof Shield }> = [
    { id: 'army', label: uk ? 'Армія' : 'Army', Icon: Shield },
    { id: 'industry', label: uk ? 'Індустрія' : 'Industry', Icon: Factory },
    { id: 'navy', label: uk ? 'Флот' : 'Navy', Icon: Ship },
    { id: 'airforce', label: uk ? 'Авіація' : 'Air Force', Icon: Plane },
  ];

  return (
    <PanelShell
      title={
        adminInstantResearch
          ? uk
            ? 'Дослідження · ADMIN'
            : 'Research · ADMIN'
          : uk
            ? 'Дослідження'
            : 'Research'
      }
      icon={<FlaskConical className="h-6 w-6 text-[#79d7ff]" />}
      helpText={
        adminInstantResearch
          ? uk
            ? 'Режим адміністратора: натисніть будь-яку технологію для миттєвого вивчення без кулдауна, вимог та вартості.'
            : 'Admin mode active: click any tech to complete it instantly with zero cooldown, prerequisites, or cost.'
          : uk
            ? 'Обирайте технології для вільних лабораторій. Час дослідження рахується автоматично з ходом ігрового часу.'
            : 'Assign technologies to free labs. Progress advances automatically as game days pass.'
      }
      soundEnabled={soundEnabled}
      onClose={onClose}
      maxWidthClass="max-w-[1120px]"
    >
      {/* Top Branch Tabs */}
      <div className="mb-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map(({ id, label, Icon }) => {
          const stats = branchCounts[id];
          const active = branch === id;
          const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                playSubtleClick(soundEnabled);
                setBranch(id);
              }}
              className={`flex min-h-[50px] cursor-pointer items-center justify-between gap-2 rounded-[14px] border-2 px-3.5 transition-all ${
                active
                  ? 'border-[#ffd45c] bg-gradient-to-b from-[#9aa6b6] to-[#6d7888] shadow'
                  : 'border-[#161c24] bg-gradient-to-b from-[#7a8391] to-[#596270] hover:brightness-105'
              }`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <Icon className="h-5 w-5 shrink-0 text-[#eef4fc]" />
                <span
                  className="truncate font-display text-lg font-bold text-white"
                  style={{ textShadow: OUTLINE }}
                >
                  {label}
                </span>
              </div>
              <div className="flex shrink-0 flex-col items-end">
                <span className="font-mono text-xs font-bold text-white tabular-nums">
                  {stats.done}/{stats.total}
                </span>
                <span className="mt-0.5 h-1.5 w-10 overflow-hidden rounded-full bg-[#1e2530]">
                  <span className="block h-full bg-[#7be884]" style={{ width: `${pct}%` }} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Grid: Rows + Right LABS Column */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1fr_205px]">
        {/* Research Rows (vertically scrollable for tall branches like Air Force) */}
        <div className="max-h-[min(62vh,520px)] space-y-1.5 overflow-x-auto overflow-y-auto pr-1 pb-1">
          {rows.map(([rowKey, row], idx) => (
            <div
              key={rowKey}
              className={`flex min-w-[600px] items-center gap-2.5 rounded-[12px] border border-[#181f29]/45 px-3 py-2 ${
                ROW_TINTS[idx % ROW_TINTS.length]
              }`}
            >
              <div
                className="w-[116px] shrink-0 font-display text-[17px] leading-tight font-bold text-white"
                style={{ textShadow: OUTLINE }}
              >
                {row.label[language]}
              </div>

              <div className="grid flex-1 grid-cols-4 gap-2.5">
                {[0, 1, 2, 3].map((col) => {
                  const tech = row.items.find((t) => t.col === col);
                  if (!tech) return <div key={col} />;

                  const isDone = completed.has(tech.id);
                  const isResearching = activeTechIds.has(tech.id);
                  const reqMet = !tech.requires || completed.has(tech.requires);
                  const canAfford = economy.treasury >= tech.cost;
                  const canStart = adminInstantResearch
                    ? !isDone
                    : !isDone && !isResearching && reqMet && hasFreeLab && canAfford;

                  return (
                    <button
                      key={tech.id}
                      type="button"
                      disabled={!canStart}
                      title={`${tech.name[language]} — ${tech.effect[language]}`}
                      onClick={() => {
                        playSubtleClick(soundEnabled);
                        onStartResearch(tech);
                      }}
                      className={`relative flex min-h-[60px] items-center justify-between gap-2 rounded-[12px] border-2 px-2.5 py-1.5 text-left transition-all ${
                        isDone
                          ? 'cursor-default border-[#78df82] bg-[#3f5944]/92'
                          : isResearching && !adminInstantResearch
                            ? 'cursor-default border-[#66d0ff] bg-[#3a5063]/92'
                            : canStart
                              ? adminInstantResearch
                                ? 'cursor-pointer border-[#6cd4ff] bg-[#354c61]/95 hover:brightness-115'
                                : 'cursor-pointer border-[#74df7e] bg-[#454d59]/92 hover:brightness-110'
                              : 'cursor-not-allowed border-[#1b222c] bg-[#3b424d]/82 opacity-80'
                      }`}
                    >
                      {MODEL_TECH_PREVIEW[tech.id] ? (
                        <UnitModelSvg
                          type={MODEL_TECH_PREVIEW[tech.id].type}
                          level={MODEL_TECH_PREVIEW[tech.id].level}
                          className={`h-9 w-10 shrink-0 ${!reqMet && !isDone ? 'opacity-45 grayscale' : ''}`}
                        />
                      ) : DRONE_TECH_PREVIEW[tech.id] ? (
                        <DroneModelSvg
                          type={DRONE_TECH_PREVIEW[tech.id].type}
                          level={DRONE_TECH_PREVIEW[tech.id].level}
                          className={`h-8 w-11 shrink-0 ${!reqMet && !isDone ? 'opacity-45 grayscale' : ''}`}
                        />
                      ) : (
                        <TechIcon
                          iconKey={tech.iconKey}
                          className={`h-6 w-6 shrink-0 ${
                            isDone
                              ? 'text-[#9bf5a2]'
                              : isResearching || (adminInstantResearch && !isDone)
                                ? 'text-[#7cd8ff]'
                                : reqMet
                                  ? 'text-[#ffd466]'
                                  : 'text-white/45'
                          }`}
                        />
                      )}
                      <div className="min-w-0 flex-1 text-right">
                        <div
                          className="text-xs leading-none font-bold text-white"
                          style={{ textShadow: OUTLINE }}
                        >
                          {tech.id === 'air_msl_1' ? (uk ? '← ППО II · I' : '← AA II · I') : tech.tier}
                        </div>
                        <div
                          className={`mt-1 font-display text-[15px] leading-none font-bold tabular-nums ${
                            isDone
                              ? 'text-[#9bf5a2]'
                              : adminInstantResearch
                                ? 'text-[#7cd8ff]'
                                : 'text-[#ffd45c]'
                          }`}
                          style={{ textShadow: OUTLINE }}
                        >
                          {isDone ? (
                            <span className="inline-flex items-center gap-0.5">
                              <Check className="h-3.5 w-3.5" /> OK
                            </span>
                          ) : adminInstantResearch ? (
                            uk ? '0с · DEV' : '0s · DEV'
                          ) : isResearching ? (
                            uk ? 'У роботі' : 'Active'
                          ) : (
                            formatCompact(tech.cost)
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right LABS Column */}
        <aside className="flex flex-col gap-2.5">
          <h3
            className="text-center font-display text-xl font-bold tracking-[0.06em] text-white uppercase"
            style={{ textShadow: OUTLINE }}
          >
            {uk ? 'ЛАБОРАТОРІЇ' : 'LABS'}
          </h3>

          {economy.labs.map((lab) => {
            if (lab.locked) {
              const affordable = economy.treasury >= lab.unlockCost;
              return (
                <button
                  key={lab.id}
                  type="button"
                  disabled={!affordable}
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onUnlockLab();
                  }}
                  className={`flex min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-[16px] border-2 px-3 py-3 text-center transition-all ${
                    affordable
                      ? 'cursor-pointer border-[#ffd45c] bg-[#665b41]/85 hover:brightness-110'
                      : 'cursor-not-allowed border-[#9b8142] bg-[#575243]/80 opacity-90'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#161c24] bg-[#4a4232]">
                    <Lock className="h-5 w-5 text-[#ffd45c]" />
                  </span>
                  <span
                    className="font-display text-lg font-bold text-[#ffe27a]"
                    style={{ textShadow: OUTLINE }}
                  >
                    {uk ? 'Відкрити слот' : 'Unlock lab'}
                  </span>
                  <span className="font-mono text-xs font-bold text-white/90">
                    {formatCompact(lab.unlockCost)} 🪙
                  </span>
                </button>
              );
            }

            const tech = lab.techId ? RESEARCH_TREE.find((t) => t.id === lab.techId) : null;
            const pct =
              tech && lab.totalDays > 0
                ? Math.min(100, Math.round((lab.progressDays / lab.totalDays) * 100))
                : 0;

            return (
              <div
                key={lab.id}
                className={`flex min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-[16px] border-2 px-3 py-3 text-center ${
                  tech
                    ? 'border-[#6cd4ff] bg-[#435666]/88'
                    : 'border-[#78df82] bg-[#4c6152]/82'
                }`}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#161c24] bg-[#36414d]">
                  <Microscope
                    className={`h-5 w-5 ${tech ? 'text-[#7ad8ff]' : 'text-[#ffd45c]'}`}
                  />
                </span>
                {tech ? (
                  <>
                    <span
                      className="font-display text-base leading-tight font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {tech.name[language]}
                    </span>
                    <div className="h-2 w-full overflow-hidden rounded-full border border-[#161c24] bg-[#1e2630]">
                      <div
                        className="h-full bg-[#6cd4ff] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex w-full items-center justify-between text-[11px] font-bold text-white/85">
                      <span>{pct}%</span>
                      <button
                        type="button"
                        onClick={() => {
                          playSubtleClick(soundEnabled);
                          onCancelLab(lab.id);
                        }}
                        className="cursor-pointer text-[#ff9b9b] hover:text-white"
                      >
                        {uk ? 'Скасувати' : 'Cancel'}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span
                      className="font-display text-lg font-bold text-white"
                      style={{ textShadow: OUTLINE }}
                    >
                      {uk ? 'Вільний слот' : 'Free lab'}
                    </span>
                    <span className="text-xs font-semibold text-white/85">
                      {uk ? 'Оберіть технологію' : 'Pick a tech'}
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </aside>
      </div>
    </PanelShell>
  );
}
