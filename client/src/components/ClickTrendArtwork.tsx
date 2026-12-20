import { useEffect, useRef, useState } from 'react';

export function ClickTrendArtwork() {
  const artworkRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = artworkRef.current;
    if (!element) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={artworkRef}
      data-visible={isVisible}
      aria-hidden="true"
      className="click-trend relative h-36 overflow-hidden rounded-2xl border border-indigo-100/80 bg-[#fbfaf6] sm:h-40"
    >
      <svg
        className="absolute inset-0 h-full w-full"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 360 160"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="click-trend-dots" width="10" height="10" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r="0.7" fill="#5145d9" fillOpacity="0.16" />
          </pattern>
          <linearGradient
            id="click-trend-area-fill"
            x1="180"
            y1="28"
            x2="180"
            y2="146"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#7569ef" stopOpacity="0.2" />
            <stop offset="1" stopColor="#7569ef" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="360" height="160" fill="url(#click-trend-dots)" opacity="0.46" />
        <path
          d="M16 52H344M16 84H344M16 116H344"
          stroke="#94a3b8"
          strokeDasharray="2 7"
          strokeOpacity="0.27"
        />
        <path
          className="click-trend__area"
          d="M16 128C42 126 54 106 78 108s39 18 64-5 37 4 62-25 37 14 63-16 46 3 77-34v120H16V128Z"
          fill="url(#click-trend-area-fill)"
        />
        <path
          className="click-trend__line"
          pathLength={1}
          d="M16 128C42 126 54 106 78 108s39 18 64-5 37 4 62-25 37 14 63-16 46 3 77-34"
          stroke="#5548df"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.5"
        />
        <circle
          className="click-trend__pulse"
          cx="344"
          cy="28"
          r="7"
          fill="none"
          stroke="#5548df"
          strokeWidth="1.5"
        />
        <g fill="#fbfaf6" stroke="#5548df" strokeWidth="2">
          <circle
            className="click-trend__marker click-trend__marker--one"
            cx="78"
            cy="108"
            r="3.5"
          />
          <circle
            className="click-trend__marker click-trend__marker--two"
            cx="142"
            cy="103"
            r="3.5"
          />
          <circle
            className="click-trend__marker click-trend__marker--three"
            cx="204"
            cy="78"
            r="3.5"
          />
          <circle
            className="click-trend__marker click-trend__marker--four"
            cx="267"
            cy="62"
            r="3.5"
          />
          <circle
            className="click-trend__marker click-trend__marker--five"
            cx="344"
            cy="28"
            r="4"
          />
        </g>
      </svg>

      <div className="absolute top-3 left-4 flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
        <span className="text-[10px] font-medium text-slate-600">Daily click trend</span>
      </div>
      <span className="absolute right-3 bottom-3 rounded-full border border-slate-200/80 bg-white/90 px-2.5 py-1 font-mono text-[9px] text-slate-500">
        7-day view
      </span>
    </div>
  );
}
