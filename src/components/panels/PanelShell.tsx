import { useState, type ReactNode } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { playSubtleClick } from '../../utils/sound';

interface PanelShellProps {
  title: string;
  icon: ReactNode;
  helpText?: string;
  soundEnabled: boolean;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  titleCenter?: boolean;
  titleTrailing?: ReactNode;
}

export function PanelShell({
  title,
  icon,
  helpText,
  soundEnabled,
  onClose,
  children,
  maxWidthClass = 'max-w-[1040px]',
  titleCenter = false,
  titleTrailing,
}: PanelShellProps) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="backdrop-enter fixed inset-0 z-40 flex items-center justify-center bg-[#233245]/52 p-3 pt-[74px] pb-5 sm:p-6 sm:pt-[76px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          playSubtleClick(soundEnabled);
          onClose();
        }
      }}
    >
      <div
        className={`panel-enter flex max-h-[82vh] w-full ${maxWidthClass} flex-col rounded-[22px] border-2 border-[#161c24]/85 bg-[#535c69]/88 shadow-[0_24px_64px_rgba(0,0,0,0.58)]`}
      >
        {/* Header Bar */}
        <div className="relative flex shrink-0 items-center justify-between gap-3 px-4 pt-3.5 pb-2.5 sm:px-5">
          {titleCenter ? (
            <>
              <div className="flex items-center gap-2">
                {helpText && (
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setShowHelp((v) => !v);
                    }}
                    aria-label="Help"
                    className="flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#171d26] bg-gradient-to-b from-[#98a1ae] to-[#68717f] text-[#ffd45c] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.35)] hover:from-[#a8b1be] hover:to-[#76808f]"
                  >
                    <HelpCircle className="h-5 w-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="shrink-0 text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]">
                  {icon}
                </span>
                <h2
                  className="font-display text-[clamp(1.65rem,3vw,2.45rem)] leading-none font-bold tracking-[0.02em] text-white"
                  style={{
                    textShadow:
                      '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 4px 10px rgba(0,0,0,0.55)',
                  }}
                >
                  {title}
                </h2>
                {titleTrailing && (
                  <span className="shrink-0 text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.65)]">
                    {titleTrailing}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  playSubtleClick(soundEnabled);
                  onClose();
                }}
                aria-label="Close"
                className="flex h-[42px] w-[46px] cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#171d26] bg-gradient-to-b from-[#b45b5b] to-[#7c3535] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_6px_rgba(0,0,0,0.38)] transition-all hover:from-[#c96a6a] hover:to-[#8d3d3d] active:translate-y-px"
              >
                <X className="h-5 w-5 stroke-[2.8]" />
              </button>
            </>
          ) : (
            <>
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full border-2 border-[#161c24] bg-gradient-to-b from-[#7a8494] to-[#4e5663] shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_3px_8px_rgba(0,0,0,0.45)]">
                  {icon}
                </div>
                <h2
                  className="truncate font-display text-[clamp(1.65rem,3vw,2.45rem)] leading-none font-bold tracking-[0.02em] text-white"
                  style={{
                    textShadow:
                      '0 2px 0 #141a22, 0 -1px 0 #141a22, 2px 0 0 #141a22, -2px 0 0 #141a22, 0 4px 10px rgba(0,0,0,0.55)',
                  }}
                >
                  {title}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {helpText && (
                  <button
                    type="button"
                    onClick={() => {
                      playSubtleClick(soundEnabled);
                      setShowHelp((v) => !v);
                    }}
                    aria-label="Help"
                    className="flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#171d26] bg-gradient-to-b from-[#98a1ae] to-[#68717f] text-[#ffd45c] shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_3px_6px_rgba(0,0,0,0.35)] hover:from-[#a8b1be] hover:to-[#76808f]"
                  >
                    <HelpCircle className="h-5 w-5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playSubtleClick(soundEnabled);
                    onClose();
                  }}
                  aria-label="Close"
                  className="flex h-[42px] w-[46px] cursor-pointer items-center justify-center rounded-[12px] border-2 border-[#171d26] bg-gradient-to-b from-[#b45b5b] to-[#7c3535] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_6px_rgba(0,0,0,0.38)] transition-all hover:from-[#c96a6a] hover:to-[#8d3d3d] active:translate-y-px"
                >
                  <X className="h-5 w-5 stroke-[2.8]" />
                </button>
              </div>
            </>
          )}

          {showHelp && helpText && (
            <div className="absolute top-[60px] right-4 z-50 max-w-xs rounded-[12px] border-2 border-[#171d26] bg-[#2a3340] p-3 text-xs font-medium text-[#eef2f7] shadow-2xl">
              {helpText}
            </div>
          )}
        </div>

        {/* Panel Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-5 sm:pb-5 [scrollbar-color:#262f3b_transparent] [scrollbar-width:thin]">
          {children}
        </div>
      </div>
    </div>
  );
}
