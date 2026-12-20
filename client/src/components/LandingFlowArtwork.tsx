import { BrandMark } from './BrandMark';

export function LandingFlowArtwork() {
  return (
    <div
      aria-hidden="true"
      className="landing-flow-art relative isolate h-40 overflow-hidden bg-[#f4f0e7]"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 560 160"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="landing-art-halftone" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.8" fill="#5145d9" fillOpacity="0.22" />
          </pattern>
          <radialGradient id="landing-art-fade" cx="78%" cy="44%" r="66%">
            <stop offset="0" stopColor="white" stopOpacity="0.88" />
            <stop offset="0.68" stopColor="white" stopOpacity="0.62" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </radialGradient>
          <mask id="landing-art-mask">
            <rect width="560" height="160" fill="url(#landing-art-fade)" />
          </mask>
        </defs>

        <rect
          width="560"
          height="160"
          fill="url(#landing-art-halftone)"
          mask="url(#landing-art-mask)"
        />
        <path
          d="M268 43C316 43 248 118 290 118"
          stroke="#5145d9"
          strokeDasharray="2 6"
          strokeLinecap="round"
          strokeOpacity="0.28"
          strokeWidth="2"
        />
        <path
          className="landing-flow-art__trace"
          pathLength={1}
          d="M268 43C316 43 248 118 290 118"
          stroke="#5145d9"
          strokeLinecap="round"
          strokeWidth="2"
        />
        <path
          className="landing-flow-art__arrow"
          d="m282 110 8 8-8 8"
          stroke="#5145d9"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.68"
          strokeWidth="2"
        />
        <circle
          className="landing-flow-art__node"
          cx="268"
          cy="43"
          r="2.5"
          fill="#5145d9"
          fillOpacity="0.72"
        />
      </svg>

      <div className="landing-flow-art__source absolute top-4 left-[4%] w-[44%] rounded-xl border border-white/80 bg-white/90 p-2.5 shadow-[0_12px_26px_-20px_rgba(41,37,36,0.45)] backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
          <span className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
            DESTINATION
          </span>
        </div>
        <p className="mt-1.5 truncate font-mono text-[10px] leading-4 text-slate-700">
          example.com/notes/why-links-get-long
        </p>
      </div>

      <div className="landing-flow-art__target absolute right-[4%] bottom-4 flex w-[42%] items-center gap-2 rounded-xl border border-white/90 bg-white/95 p-2 shadow-[0_12px_26px_-20px_rgba(41,37,36,0.45)] backdrop-blur-sm">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
          <BrandMark className="h-4 w-4" />
        </span>
        <span className="min-w-0">
          <span className="block text-[9px] font-semibold tracking-widest text-indigo-700">
            SHORT LINK
          </span>
          <span className="block truncate font-mono text-[10px] leading-4 text-slate-800">
            /notes
          </span>
        </span>
      </div>

      <div className="absolute bottom-4.75 left-[5%] flex items-center gap-2">
        <span className="landing-flow-art__bars flex h-4 items-end gap-0.75" aria-hidden="true">
          <span className="h-1.5 w-1 rounded-sm bg-indigo-300" />
          <span className="h-2.5 w-1 rounded-sm bg-indigo-400" />
          <span className="h-3.5 w-1 rounded-sm bg-indigo-600" />
          <span className="h-2 w-1 rounded-sm bg-indigo-400" />
          <span className="h-3 w-1 rounded-sm bg-indigo-500" />
        </span>
        <span className="text-[8px] font-semibold tracking-[0.12em] text-slate-600">
          CLICK SIGNAL
        </span>
      </div>
    </div>
  );
}
