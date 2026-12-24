import type { CSSProperties, PointerEventHandler, ReactNode } from 'react';

/** Size in design units: scales with the device frame (see --u in app.css). */
export const U = (n: number) => `calc(var(--u) * ${n})`;

export function Modal({
    title,
    onClose,
    children,
    wide,
    slim,
    zClassName = 'z-40',
    maxWidthOverride,
    titleFontPx,
    closeSizePx,
}: {
    title: string;
    onClose: () => void;
    children: ReactNode;
    wide?: boolean;
    slim?: boolean;
    zClassName?: string;
    maxWidthOverride?: string;
    titleFontPx?: number;
    closeSizePx?: number;
}) {
    return (
        <div
            className={`absolute inset-0 ${zClassName} flex items-center justify-center bg-[#02070A]/85 p-1.5 sm:p-3 overflow-hidden backdrop-blur-sm`}
            onPointerDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                className={`pop frost-box flex w-full flex-col overflow-hidden rounded-2xl border border-[#0297DE]/55 shadow-[0_0_36px_rgba(2,151,222,0.25)] ${
                    maxWidthOverride ? 'max-h-[92vh] max-h-[92dvh]' : 'max-h-[96vh] max-h-[96dvh]'
                }`}
                style={{
                    maxWidth:
                        maxWidthOverride ??
                        (slim
                            ? 'min(96vw, 480px)'
                            : wide
                            ? 'min(98vw, 760px)'
                            : 'min(96vw, 580px)'),
                }}
            >
                {/* Slim Header Bar with explicit Back Button + Title + Close Button */}
                <div className="flex items-center justify-between border-b border-[#0297DE]/35 px-3 py-2 bg-[#05121d]/90 shrink-0 gap-2">
                    <button
                        onClick={onClose}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[#081f30] hover:bg-[#0297DE]/25 border border-[#0297DE]/40 text-[#38bdf8] hover:text-[#f8fafc] font-extrabold text-xs transition-colors shrink-0 cursor-pointer"
                        style={
                            closeSizePx
                                ? { minHeight: `${closeSizePx}px`, fontSize: `${Math.max(12, Math.round((titleFontPx ?? 14) * 0.8))}px` }
                                : undefined
                        }
                        title="Return to Main Menu"
                        aria-label="Back to Main Menu"
                    >
                        <span>←</span>
                        <span className="hidden xs:inline sm:inline">Main Menu</span>
                    </button>
                    <h2
                        className="font-extrabold tracking-wide text-[#f8fafc] text-center truncate text-xs sm:text-sm flex-1"
                        style={titleFontPx ? { fontSize: `${titleFontPx}px`, lineHeight: 1.25 } : undefined}
                    >
                        {title}
                    </h2>
                    <button
                        onClick={onClose}
                        className="rounded-full bg-[#081f30] hover:bg-[#FC734D] hover:text-[#02070A] border border-[#0297DE]/40 font-bold text-[#f8fafc] transition-colors flex items-center justify-center shrink-0 cursor-pointer w-7 h-7 text-xs"
                        style={
                            closeSizePx
                                ? { width: `${closeSizePx}px`, height: `${closeSizePx}px`, fontSize: `${Math.max(12, Math.round((titleFontPx ?? 14) * 0.85))}px` }
                                : undefined
                        }
                        aria-label="Close"
                    >
                        ✕
                    </button>
                </div>
                <div className={`overflow-y-auto text-xs sm:text-sm text-[#f8fafc] ${slim ? 'p-1.5 sm:p-2' : 'p-2.5 sm:p-3'}`}>
                    {children}
                </div>
            </div>
        </div>
    );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button
            onClick={() => onChange(!on)}
            className="flex w-full items-center justify-between rounded-xl bg-[#05121d]/90 hover:bg-[#081f30] border border-[#0297DE]/25 transition-colors cursor-pointer"
            style={{ padding: `${U(12)} ${U(16)}`, marginBottom: U(10) }}
        >
            <span className="font-semibold text-[#f8fafc]">{label}</span>
            <span
                className={`relative rounded-full transition-colors ${on ? 'bg-[#0297DE] shadow-[0_0_12px_rgba(2,151,222,0.55)]' : 'bg-[#081f30] border border-[#94a3b8]/35'}`}
                style={{ width: U(76), height: U(40) }}
            >
                <span
                    className={`absolute rounded-full transition-all ${on ? 'bg-[#f8fafc]' : 'bg-[#94a3b8]'}`}
                    style={{ top: U(4), left: on ? U(40) : U(4), width: U(32), height: U(32) }}
                />
            </span>
        </button>
    );
}

export function Chip({ active, children, onClick, style }: { active?: boolean; children: ReactNode; onClick: () => void; style?: CSSProperties }) {
    return (
        <button
            onClick={onClick}
            className={`rounded-xl font-semibold transition-all cursor-pointer border ${
                active
                    ? 'bg-[#0297DE] border-[#38bdf8] text-[#02070A] font-black shadow-[0_0_14px_rgba(2,151,222,0.55)]'
                    : 'bg-[#05121d] border-[#0297DE]/25 text-[#f8fafc] hover:bg-[#081f30] hover:border-[#0297DE]/55'
            }`}
            style={{ padding: `${U(10)} ${U(12)}`, fontSize: U(21), ...style }}
        >
            {children}
        </button>
    );
}

export function RoundBtn({
    id,
    children,
    onClick,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    size = 48,
    label,
    className = '',
    style,
    title,
}: {
    id?: string;
    children: ReactNode;
    onClick?: () => void;
    onPointerDown?: PointerEventHandler<HTMLButtonElement>;
    onPointerUp?: PointerEventHandler<HTMLButtonElement>;
    onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
    size?: number;
    label: string;
    className?: string;
    style?: CSSProperties;
    title?: string;
}) {
    return (
        <button
            id={id}
            type="button"
            aria-label={label}
            title={title || label}
            onClick={onClick}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            className={`flex items-center justify-center rounded-full border border-[#0297DE]/65 bg-[#02070A]/85 hover:bg-[#05121d] text-[#f8fafc] shadow-[0_0_12px_rgba(2,151,222,0.35)] backdrop-blur-md active:scale-95 cursor-pointer transition-colors ${className}`}
            style={{ width: U(size), height: U(size), fontSize: U(size * 0.48), ...style }}
        >
            {children}
        </button>
    );
}
