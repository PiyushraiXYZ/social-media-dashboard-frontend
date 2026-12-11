import { Outlet } from 'react-router-dom';
import { Check } from 'lucide-react';

const FEATURES = [
  'Create content with AI',
  'Make every post unmistakably yours',
  'Know what happened on each platform',
];

export function AuthLayout() {
  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[minmax(260px,24%)_1fr]">
      {/* LEFT: slim reference panel (no image) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#101b35] p-7 text-white lg:flex">
        <div
          className="pointer-events-none absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <img
            src="/socialdesk-full-logo.png"
            alt="SocialDesk by Shilsha Technologies"
            className="w-40 rounded-xl"
          />

          <p className="mt-6 max-w-[220px] text-sm leading-6 text-slate-300">
            Generate, refine, approve and publish, with every destination in view.
          </p>
        </div>

        <ul className="relative z-10 space-y-2 text-sm">
          {FEATURES.map((text) => (
            <li
              key={text}
              className="flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-200 hover:bg-white/5"
            >
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-white/10 ring-1 ring-white/20">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="text-slate-200">{text}</span>
            </li>
          ))}
        </ul>
      </aside>

      {/* RIGHT: auth form on a soft gradient */}
      <main className="relative flex min-w-0 items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/60 to-indigo-100/70 px-4 py-4 sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          <div className="auth-blob absolute -left-24 -top-24 h-72 w-72 rounded-full bg-blue-400/25 blur-3xl sm:h-96 sm:w-96" />
          <div className="auth-blob auth-blob-delay absolute -bottom-28 -right-20 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl sm:h-96 sm:w-96" />
          <div
            className="absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'radial-gradient(rgba(100,116,139,0.18) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
              maskImage:
                'radial-gradient(ellipse at center, black 30%, transparent 75%)',
              WebkitMaskImage:
                'radial-gradient(ellipse at center, black 30%, transparent 75%)',
            }}
          />
        </div>

        <div className="relative w-full max-w-[520px]">
          <Outlet />
        </div>
      </main>

      <style>{`
        .auth-blob { animation: authBlob 14s ease-in-out infinite; }
        .auth-blob-delay { animation-delay: -7s; }
        @keyframes authBlob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(24px, 18px) scale(1.08); }
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-blob { animation: none; }
        }
      `}</style>
    </div>
  );
}
