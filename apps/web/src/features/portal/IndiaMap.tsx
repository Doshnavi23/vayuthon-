import { useState } from "react";

interface StatePoint {
  code: string;
  name: string;
  x: number;
  y: number;
}

const INDIA_STATE_NODES: StatePoint[] = [
  { code: "JK", name: "Jammu and Kashmir", x: 140, y: 55 },
  { code: "LA", name: "Ladakh", x: 175, y: 45 },
  { code: "HP", name: "Himachal Pradesh", x: 165, y: 85 },
  { code: "PB", name: "Punjab", x: 135, y: 95 },
  { code: "CH", name: "Chandigarh", x: 155, y: 105 },
  { code: "UK", name: "Uttarakhand", x: 190, y: 105 },
  { code: "HR", name: "Haryana", x: 145, y: 120 },
  { code: "DL", name: "Delhi", x: 160, y: 130 },
  { code: "RJ", name: "Rajasthan", x: 105, y: 165 },
  { code: "UP", name: "Uttar Pradesh", x: 210, y: 155 },
  { code: "BR", name: "Bihar", x: 275, y: 170 },
  { code: "SK", name: "Sikkim", x: 310, y: 135 },
  { code: "AR", name: "Arunachal Pradesh", x: 380, y: 125 },
  { code: "AS", name: "Assam", x: 360, y: 155 },
  { code: "NL", name: "Nagaland", x: 390, y: 165 },
  { code: "MN", name: "Manipur", x: 385, y: 185 },
  { code: "MZ", name: "Mizoram", x: 375, y: 205 },
  { code: "TR", name: "Tripura", x: 355, y: 200 },
  { code: "ML", name: "Meghalaya", x: 345, y: 170 },
  { code: "WB", name: "West Bengal", x: 305, y: 200 },
  { code: "JH", name: "Jharkhand", x: 270, y: 205 },
  { code: "OD", name: "Odisha", x: 265, y: 245 },
  { code: "CG", name: "Chhattisgarh", x: 225, y: 235 },
  { code: "MP", name: "Madhya Pradesh", x: 175, y: 205 },
  { code: "GJ", name: "Gujarat", x: 85, y: 225 },
  { code: "DN", name: "Dadra & Nagar Haveli and Daman & Diu", x: 95, y: 255 },
  { code: "MH", name: "Maharashtra", x: 140, y: 275 },
  { code: "TS", name: "Telangana", x: 195, y: 295 },
  { code: "AP", name: "Andhra Pradesh", x: 205, y: 335 },
  { code: "GA", name: "Goa", x: 120, y: 325 },
  { code: "KA", name: "Karnataka", x: 145, y: 345 },
  { code: "PY", name: "Puducherry", x: 205, y: 385 },
  { code: "TN", name: "Tamil Nadu", x: 180, y: 395 },
  { code: "KL", name: "Kerala", x: 145, y: 405 },
  { code: "LD", name: "Lakshadweep", x: 95, y: 410 },
  { code: "AN", name: "Andaman and Nicobar Islands", x: 350, y: 390 }
];

export function IndiaMap({
  selectedState,
  onSelectState,
  layer
}: {
  selectedState: string;
  onSelectState: (code: string) => void;
  layer: string;
}) {
  const [hovered, setHovered] = useState<StatePoint | null>(null);

  return (
    <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          Interactive India Map — Layer: <span className="text-[#0D9488]">{layer}</span>
        </span>
        {hovered && (
          <span className="rounded-full bg-[#1E40AF] px-2.5 py-0.5 text-[11px] font-semibold text-white">
            {hovered.name} ({hovered.code})
          </span>
        )}
      </div>

      <svg viewBox="0 0 440 450" className="mx-auto h-80 w-full max-w-md" role="img" aria-label="Interactive India Map">
        {/* Stylized India landmass outline */}
        <path
          d="M135,35 L195,40 L215,95 L285,150 L395,120 L395,215 L335,205 L295,235 L255,285 L215,355 L180,430 L140,425 L115,345 L80,255 L70,210 L105,150 L125,85 Z"
          className="fill-slate-200/70 stroke-slate-300 dark:fill-slate-800/70 dark:stroke-slate-700"
          strokeWidth="1.5"
        />

        {INDIA_STATE_NODES.map((st) => {
          const active = st.code === selectedState;
          return (
            <g
              key={st.code}
              className="cursor-pointer"
              onMouseEnter={() => setHovered(st)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectState(st.code)}
            >
              <circle
                cx={st.x}
                cy={st.y}
                r={active ? 10 : 7}
                className={
                  active
                    ? "fill-[#0D9488] stroke-white"
                    : "fill-[#1E40AF]/80 stroke-white hover:fill-[#0D9488]"
                }
                strokeWidth="1.5"
              />
              <text
                x={st.x}
                y={st.y + 3}
                textAnchor="middle"
                className="pointer-events-none fill-white text-[7px] font-bold"
              >
                {st.code}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
