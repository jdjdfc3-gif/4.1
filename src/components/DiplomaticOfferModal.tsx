import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Coins, Handshake, ShieldAlert, Swords, Users, X } from 'lucide-react';
import type { Language } from '../data/content';
import {
  ALLIANCE_REJECTION_REASONS,
  type AllianceRejectionCode,
} from '../game/aiController';
import type { CountryData } from '../map/provinceGenerator';
import { playSubtleClick } from '../utils/sound';
import { CountryFlag } from './CountryFlag';

export type DiplomaticOfferType =
  | 'capitulation'
  | 'peace_treaty'
  | 'alliance'
  | 'trade_alliance'
  | 'call_to_arms'
  | 'demand_resources'
  | 'lend_lease'
  | 'military_access';

export interface DiplomaticDeclineSelection {
  codes: AllianceRejectionCode[];
  totalPenalty: number;
  highWarRisk: boolean;
}

export interface DiplomaticOffer {
  id: string;
  title: string;
  message: string;
  fromCountry: CountryData;
  type: DiplomaticOfferType;
  payload?: {
    moneyAmount?: number;
    manpowerAmount?: number;
    equipmentAmount?: number;
    truceDays?: number;
    isDemand?: boolean;
    targetCountry?: CountryData;
    terms?: string[];
  };
  onAccept: () => void;
  onDecline: () => void;
}

interface DiplomaticOfferModalProps {
  offer: DiplomaticOffer | null;
  language: Language;
  soundEnabled: boolean;
  onResolve: (accepted: boolean, decline?: DiplomaticDeclineSelection) => void;
}

export function DiplomaticOfferModal({
  offer,
  language,
  soundEnabled,
  onResolve,
}: DiplomaticOfferModalProps) {
  const [step, setStep] = useState<'offer' | 'decline_reasons'>('offer');
  const [selectedCodes, setSelectedCodes] = useState<AllianceRejectionCode[]>([]);

  useEffect(() => {
    setStep('offer');
    setSelectedCodes([]);
  }, [offer?.id]);

  if (!offer) return null;
  const uk = language === 'uk';

  const typeBadge =
    offer.type === 'capitulation'
      ? {
          icon: <ShieldAlert className="h-4 w-4 text-[#ffd45c]" />,
          label: uk ? 'Капітуляція' : 'Capitulation',
          border: 'border-[#e0b84b]',
          bg: 'bg-[#4f3e19]/80 text-[#ffe699]',
        }
      : offer.type === 'peace_treaty'
        ? {
            icon: <Handshake className="h-4 w-4 text-[#8ee6a0]" />,
            label: uk ? 'Мирний договір' : 'Peace Treaty',
            border: 'border-[#61b573]',
            bg: 'bg-[#1f4228]/80 text-[#b4f5c1]',
          }
        : offer.type === 'call_to_arms'
          ? {
              icon: <Swords className="h-4 w-4 text-[#ff9393]" />,
              label: uk ? 'Заклик союзника до війни' : 'Ally Call to Arms',
              border: 'border-[#e05252]',
              bg: 'bg-[#4b2020]/85 text-[#ffc2c2]',
            }
          : offer.type === 'demand_resources'
            ? {
                icon: <Users className="h-4 w-4 text-[#ffb76b]" />,
                label: uk ? 'Вимога ресурсів' : 'Resource Demand',
                border: 'border-[#e08b3b]',
                bg: 'bg-[#4a2f16]/85 text-[#ffd9ad]',
              }
            : offer.type === 'lend_lease'
              ? {
                  icon: <Coins className="h-4 w-4 text-[#ffe170]" />,
                  label: uk ? 'Допомога / Ленд-ліз' : 'Aid / Lend-Lease',
                  border: 'border-[#ffd45c]',
                  bg: 'bg-[#473c1f]/80 text-[#ffeca3]',
                }
              : offer.type === 'trade_alliance'
                ? {
                    icon: <Coins className="h-4 w-4 text-[#6ee7b7]" />,
                    label: uk ? 'Торговельний альянс' : 'Trade Alliance',
                    border: 'border-[#34d399]',
                    bg: 'bg-[#153e32]/85 text-[#a7f3d0]',
                  }
              : offer.type === 'military_access'
                ? {
                    icon: <Handshake className="h-4 w-4 text-[#93c5fd]" />,
                    label: uk ? 'Право проходу військ' : 'Military Access',
                    border: 'border-[#60a5fa]',
                    bg: 'bg-[#1d3557]/80 text-[#bfdbfe]',
                  }
                : {
                    icon: <Handshake className="h-4 w-4 text-[#8bc9ff]" />,
                    label: uk ? 'Пропозиція альянсу' : 'Alliance Proposal',
                    border: 'border-[#5ea8e6]',
                    bg: 'bg-[#1e3852]/80 text-[#b8deff]',
                  };

  const toggleReason = (code: AllianceRejectionCode) => {
    playSubtleClick(soundEnabled);
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const totalPenalty = ALLIANCE_REJECTION_REASONS.reduce(
    (sum, item) => (selectedCodes.includes(item.code) ? sum + item.penalty : sum),
    0
  );
  const highWarRisk = ALLIANCE_REJECTION_REASONS.some(
    (item) => selectedCodes.includes(item.code) && item.highWarRisk
  );
  const isDemand = !!offer.payload?.isDemand;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[18px] border-2 bg-gradient-to-b from-[#2c3440] to-[#1a2029] text-white shadow-[0_24px_70px_rgba(0,0,0,0.75)] ${
          step === 'decline_reasons'
            ? 'max-w-[530px] border-[#d65454]/90'
            : 'max-w-[495px] border-[#c8a855]/85'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/12 bg-[#232a35]/90 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <CountryFlag
              code={offer.fromCountry.meta.code}
              fallbackColor={offer.fromCountry.meta.color}
              isFreeState={offer.fromCountry.meta.isFreeState}
              separatistFlag={offer.fromCountry.meta.separatistFlag}
              className="h-[34px] w-[52px] shrink-0 rounded-[5px] shadow"
            />
            <div className="min-w-0">
              <div className="truncate font-display text-lg leading-tight font-bold text-white">
                {offer.fromCountry.meta[language]}
              </div>
              <div
                className={`mt-1 inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-bold ${
                  step === 'decline_reasons'
                    ? 'border-[#e05252] bg-[#4a2020] text-[#ffb8b8]'
                    : `${typeBadge.border} ${typeBadge.bg}`
                }`}
              >
                {step === 'decline_reasons' ? <X className="h-3.5 w-3.5" /> : typeBadge.icon}
                <span>
                  {step === 'decline_reasons'
                    ? uk
                      ? 'Оберіть причину відмови'
                      : 'Choose refusal reason'
                    : typeBadge.label}
                </span>
              </div>
            </div>
          </div>
          <span className="shrink-0 rounded-[7px] border border-[#ffd45c]/45 bg-[#3e331c] px-2 py-1 text-[10px] font-bold tracking-wide text-[#ffe082] uppercase">
            {uk ? 'Пауза' : 'Paused'}
          </span>
        </div>

        {step === 'offer' ? (
          <>
            {/* Body */}
            <div className="space-y-3 px-5 py-4">
              <h3 className="text-base font-extrabold text-[#ffe49c]">{offer.title}</h3>
              <p className="text-sm leading-relaxed font-medium text-white/90">{offer.message}</p>

              {offer.payload?.targetCountry && (
                <div className="flex items-center gap-2.5 rounded-[10px] border border-[#e05252]/45 bg-[#3d1e1e]/70 px-3 py-2 text-xs font-bold text-[#ffd2d2]">
                  <Swords className="h-4 w-4 shrink-0 text-[#ff8f8f]" />
                  <span>{uk ? 'Ціль:' : 'Target:'}</span>
                  <CountryFlag
                    code={offer.payload.targetCountry.meta.code}
                    fallbackColor={offer.payload.targetCountry.meta.color}
                    isFreeState={offer.payload.targetCountry.meta.isFreeState}
                    separatistFlag={offer.payload.targetCountry.meta.separatistFlag}
                    className="h-[18px] w-[28px] shrink-0 rounded-[3px] shadow"
                  />
                  <span className="truncate text-white">
                    {offer.payload.targetCountry.meta[language]}
                  </span>
                </div>
              )}

              {offer.payload &&
                (offer.payload.moneyAmount ||
                  offer.payload.manpowerAmount ||
                  offer.payload.equipmentAmount ||
                  offer.payload.truceDays ||
                  (offer.payload.terms && offer.payload.terms.length > 0)) && (
                  <div className="space-y-2 rounded-[10px] border border-white/12 bg-[#161c24]/80 px-3.5 py-2.5 text-xs font-bold">
                    {(offer.payload.moneyAmount ||
                      offer.payload.manpowerAmount ||
                      offer.payload.equipmentAmount ||
                      offer.payload.truceDays) && (
                      <div className="flex flex-wrap gap-3">
                        {offer.payload.moneyAmount && (
                          <span className={isDemand ? 'text-[#ff9393]' : 'text-[#8ef096]'}>
                            {isDemand ? '-' : '+'}
                            {offer.payload.moneyAmount.toLocaleString()} 💰
                          </span>
                        )}
                        {offer.payload.manpowerAmount && (
                          <span className={isDemand ? 'text-[#ff9393]' : 'text-[#a5d8ff]'}>
                            {isDemand ? '-' : '+'}
                            {offer.payload.manpowerAmount.toLocaleString()}{' '}
                            {uk ? 'рекрутів' : 'manpower'}
                          </span>
                        )}
                        {offer.payload.equipmentAmount && (
                          <span className={isDemand ? 'text-[#ff9393]' : 'text-[#9fd0ff]'}>
                            {isDemand ? '-' : '+'}
                            {offer.payload.equipmentAmount} {uk ? 'спорядж.' : 'equip.'}
                          </span>
                        )}
                        {offer.payload.truceDays && (
                          <span className="text-[#ffe082]">
                            {uk
                              ? `Перемир'я: ${offer.payload.truceDays} дн.`
                              : `Truce: ${offer.payload.truceDays}d`}
                          </span>
                        )}
                      </div>
                    )}
                    {offer.payload.terms && offer.payload.terms.length > 0 && (
                      <ul className="space-y-1 text-[11.5px] font-semibold text-white/85">
                        {offer.payload.terms.map((term, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="mt-[2px] text-[#ffe082]">•</span>
                            <span>{term}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
            </div>

            {/* Footer Accept / Decline Buttons */}
            <div className="flex items-center justify-end gap-2.5 border-t border-white/12 bg-[#1c222b]/90 px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  setStep('decline_reasons');
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#d14b4b] to-[#962929] px-5 text-sm font-bold text-white shadow hover:brightness-110 active:translate-y-px"
              >
                <X className="h-4 w-4" />
                <span>{uk ? 'Відмовитися' : 'Decline'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onResolve(true);
                }}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#4bb562] to-[#2d8240] px-5 text-sm font-bold text-white shadow hover:brightness-110 active:translate-y-px"
              >
                <Check className="h-4 w-4" />
                <span>{uk ? 'Прийняти' : 'Accept'}</span>
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Step 2: 8 Diplomatic Refusal Reasons (Player declining bot's offer) */}
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-5 py-3.5">
              <p className="text-xs font-semibold text-white/80">
                {uk
                  ? 'Оберіть одну або кілька дипломатичних причин відмови — це вплине на шкалу стосунків:'
                  : 'Select one or more diplomatic refusal reasons — this affects the relations scale:'}
              </p>
              {ALLIANCE_REJECTION_REASONS.map((opt) => {
                const checked = selectedCodes.includes(opt.code);
                return (
                  <label
                    key={opt.code}
                    onClick={(e) => {
                      e.preventDefault();
                      toggleReason(opt.code);
                    }}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border-2 px-3 py-2 text-[13px] font-semibold transition-colors ${
                      checked
                        ? opt.highWarRisk
                          ? 'border-[#ff6b6b] bg-[#5c1f1f]/90 text-white'
                          : 'border-[#e05252] bg-[#4b2323]/80 text-white'
                        : 'border-[#161c24] bg-[#202631]/80 text-white/85 hover:bg-[#2a313e]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border-2 ${
                          checked
                            ? 'border-[#ff9f9f] bg-[#dc2626] text-white'
                            : 'border-white/40 bg-[#14181f]'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <span className="leading-snug">
                        {opt.title[language]}
                        {opt.highWarRisk && (
                          <span className="ml-1.5 inline-block rounded bg-[#7f1d1d] px-1.5 py-0.5 text-[10px] font-extrabold text-[#fecaca] uppercase">
                            {uk ? 'Ризик війни' : 'War risk'}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-[6px] border border-[#ff7878]/40 bg-[#3a1a1a] px-2 py-0.5 font-mono text-xs font-bold text-[#ff9393] tabular-nums">
                      {opt.penalty}
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/12 bg-[#1c222b]/90 px-5 py-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    setStep('offer');
                  }}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-[10px] border-2 border-[#161c24] bg-[#364050] px-3 text-xs font-bold text-white hover:brightness-110"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{uk ? 'Назад' : 'Back'}</span>
                </button>
                <div className="text-xs font-bold">
                  <span className="text-white/75">{uk ? 'Вплив: ' : 'Impact: '}</span>
                  <span className="font-mono text-sm text-[#ff8f8f] tabular-nums">
                    {selectedCodes.length > 0 ? totalPenalty : 0}
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={selectedCodes.length === 0}
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onResolve(false, {
                    codes: selectedCodes,
                    totalPenalty,
                    highWarRisk,
                  });
                }}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#d14b4b] to-[#962929] px-4 text-sm font-bold text-white shadow hover:brightness-110 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>{uk ? 'Готово' : 'Done'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export interface AllianceResponsePayload {
  country: CountryData;
  accepted: boolean;
  reasonTitle?: string;
  reason: string;
  opinionDelta: number;
  newOpinion: number;
  allianceCount: number;
  maxAlliances: number;
}

interface AllianceResponseModalProps {
  response: AllianceResponsePayload | null;
  language: Language;
  soundEnabled: boolean;
  onClose: () => void;
}

export function AllianceResponseModal({
  response,
  language,
  soundEnabled,
  onClose,
}: AllianceResponseModalProps) {
  if (!response) return null;
  const uk = language === 'uk';
  const name = response.country.meta[language];
  const deltaText =
    response.opinionDelta > 0
      ? `+${response.opinionDelta}`
      : `${response.opinionDelta}`;
  const newOpText =
    response.newOpinion > 0 ? `+${response.newOpinion}` : `${response.newOpinion}`;

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div
        className={`w-full max-w-[470px] overflow-hidden rounded-[18px] border-2 bg-gradient-to-b from-[#2c3440] to-[#1a2029] text-white shadow-[0_24px_70px_rgba(0,0,0,0.78)] ${
          response.accepted ? 'border-[#57c26f]/90' : 'border-[#d65454]/90'
        }`}
      >
        <div className="flex items-center gap-3.5 border-b border-white/12 bg-[#232a35]/90 px-5 py-4">
          <CountryFlag
            code={response.country.meta.code}
            fallbackColor={response.country.meta.color}
            isFreeState={response.country.meta.isFreeState}
            separatistFlag={response.country.meta.separatistFlag}
            className="h-[38px] w-[58px] shrink-0 rounded-[5px] shadow"
          />
          <div className="min-w-0">
            <div className="truncate font-display text-lg font-bold text-white">{name}</div>
            <div
              className={`mt-1 inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-[11px] font-bold ${
                response.accepted
                  ? 'border-[#57c26f] bg-[#1d3e25] text-[#a7f3b8]'
                  : 'border-[#d65454] bg-[#471f1f] text-[#ffb3b3]'
              }`}
            >
              {response.accepted ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              <span>
                {response.accepted
                  ? uk
                    ? 'Пропозицію прийнято'
                    : 'Proposal Accepted'
                  : uk
                    ? 'Пропозицію відхилено'
                    : 'Proposal Declined'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-3 px-5 py-4">
          <h3
            className={`text-base font-extrabold leading-snug ${
              response.accepted ? 'text-[#9bf5ad]' : 'text-[#ff9c9c]'
            }`}
          >
            {response.accepted
              ? uk
                ? `Держава ${name} ПРИЙНЯЛА вашу пропозицію альянсу!`
                : `${name} ACCEPTED your alliance proposal!`
              : uk
                ? `Держава ${name} ВІДХИЛИЛА вашу пропозицію альянсу`
                : `${name} DECLINED your alliance proposal`}
          </h3>

          <p className="text-sm leading-relaxed font-medium text-white/90">{response.reason}</p>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-white/12 bg-[#161c24]/85 px-3.5 py-2.5 text-xs font-bold">
            <span
              className={
                response.opinionDelta > 0
                  ? 'text-[#8ef096]'
                  : response.opinionDelta < 0
                    ? 'text-[#ff9393]'
                    : 'text-white/80'
              }
            >
              {uk
                ? `${deltaText} до відносин (тепер ${newOpText})`
                : `${deltaText} opinion (now ${newOpText})`}
            </span>
            <span className="text-[#ffe082] tabular-nums">
              {uk
                ? `Альянси: ${response.allianceCount}/${response.maxAlliances}`
                : `Alliances: ${response.allianceCount}/${response.maxAlliances}`}
            </span>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/12 bg-[#1c222b]/90 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              playSubtleClick(soundEnabled);
              onClose();
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border-2 border-[#161c24] bg-gradient-to-b from-[#8b94a2] to-[#575f6d] px-5 text-sm font-bold text-white shadow hover:brightness-110 active:translate-y-px"
          >
            {uk ? 'Зрозуміло' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
}
