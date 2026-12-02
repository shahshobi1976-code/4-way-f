import { useStore } from '../state/store';
import { U } from './kit';

export function LoadingScreen() {
    const p = useStore((s) => s.loadProgress);
    return (
        <div className="circuit absolute inset-0 z-50 flex flex-col items-center justify-center">
            {/* Game artwork badge with Ludo Dethroned 3D logo */}
            <div
                className="relative mb-5 flex items-center justify-center rounded-2xl overflow-hidden border-2 border-[#0297DE]/75 shadow-[0_0_40px_rgba(2,151,222,0.40)]"
                style={{ width: U(280), maxWidth: '85vw', aspectRatio: '16/9' }}
            >
                <img
                    src="/assets/aistudio/image_745468f3_92e66563.jpg"
                    alt="Ludo Dethroned Logo"
                    className="w-full h-full object-cover"
                />
            </div>

            <div className="glow-title text-center font-black tracking-tight" style={{ fontSize: U(46), lineHeight: 1.05 }}>
                <span className="text-[#f8fafc]">LUDO</span>
                <br />
                <span className="text-[#FC734D]">DETHRONED</span>
            </div>
            <div className="font-black tracking-[0.35em] text-[#38bdf8]" style={{ fontSize: U(24), marginTop: U(8) }}>3D</div>
            <div
                className="overflow-hidden rounded-full bg-[#05121d] border border-[#0297DE]/45"
                style={{ width: U(380), maxWidth: '82vw', height: U(16), marginTop: U(36) }}
            >
                <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0297DE] via-[#38bdf8] to-[#FC734D] transition-[width]"
                    style={{ width: `${Math.round(p * 100)}%` }}
                />
            </div>
            <div className="text-[#94a3b8] font-semibold tracking-wider" style={{ fontSize: U(20), marginTop: U(10) }}>{Math.round(p * 100)}%</div>
        </div>
    );
}
