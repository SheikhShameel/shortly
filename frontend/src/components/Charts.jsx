import { useId, useState } from "react";
import { fmtNumber } from "../lib/format";

function niceMax(v) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * p;
}

const L = 44;
const R = 10;
const T = 12;
const B = 28;

function Grid({ max, H, W }) {
  return [0, 1, 2, 3, 4].map((t) => {
    const v = (max * t) / 4;
    const y = T + (1 - v / max) * (H - T - B);
    return (
      <g key={t}>
        <line x1={L} x2={W - R} y1={y} y2={y} stroke="rgba(30,37,48,.18)" strokeDasharray={t ? "4 4" : "0"} />
        <text x={L - 8} y={y + 4} textAnchor="end">
          {fmtNumber(v)}
        </text>
      </g>
    );
  });
}

function Readout({ item, unit }) {
  return (
    <p className="mb-2 text-sm" aria-live="polite">
      <span className="font-semibold">{item.label}</span>
      <span className="tabular ml-2 muted">
        {fmtNumber(item.value)} {unit}
      </span>
    </p>
  );
}

export function AreaChart({ data, unit = "clicks", height = 250, width = 720 }) {
  const W = width;
  const uid = useId().replace(/:/g, "");
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const n = Math.max(data.length - 1, 1);
  const x = (i) => L + (i * (W - L - R)) / n;
  const y = (v) => T + (1 - v / max) * (height - T - B);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1)} ${height - B} L${x(0)} ${height - B} Z`;
  const every = Math.ceil(data.length / 6);
  const active = hover ?? data.length - 1;

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * n))));
  }

  return (
    <div>
      <Readout item={data[active]} unit={unit} />
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="chart-svg w-full"
        role="img"
        aria-label={`${unit} over time, peak ${fmtNumber(Math.max(...data.map((d) => d.value)))}`}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <pattern id={`h${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#1f3fd1" strokeWidth="2.2" opacity=".35" />
          </pattern>
        </defs>
        <Grid max={max} H={height} W={width} />
        <path d={area} fill={`url(#h${uid})`} />
        <path d={line} fill="none" stroke="#1f3fd1" strokeWidth="2.5" strokeLinejoin="round" />
        {data.map((d, i) =>
          i % every === 0 ? (
            <text key={i} x={x(i)} y={height - 8} textAnchor="middle">
              {d.label}
            </text>
          ) : null
        )}
        <line x1={x(active)} x2={x(active)} y1={T} y2={height - B} stroke="var(--ink)" strokeWidth="1.5" />
        <circle cx={x(active)} cy={y(data[active].value)} r="5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.5" />
      </svg>
    </div>
  );
}

export function BarChart({ data, unit = "", height = 220, width = 720, labelEvery, color = "#1f3fd1", highlightLast = false }) {
  const W = width;
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const slot = (W - L - R) / data.length;
  const bw = Math.max(Math.min(slot * 0.68, 26), 4);
  const every = labelEvery || Math.ceil(data.length / 7);
  const active = hover ?? data.length - 1;

  return (
    <div>
      <Readout item={data[active]} unit={unit} />
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="chart-svg w-full"
        role="img"
        aria-label={`Bar chart, ${data.length} bars, peak ${fmtNumber(Math.max(...data.map((d) => d.value)))} ${unit}`}
        onMouseLeave={() => setHover(null)}
      >
        <Grid max={max} H={height} W={width} />
        {data.map((d, i) => {
          const h = (d.value / max) * (height - T - B);
          const cx = L + slot * i + slot / 2;
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={L + slot * i} y={T} width={slot} height={height - T - B} fill="transparent" />
              <rect
                className="chart-bar"
                x={cx - bw / 2}
                y={height - B - h}
                width={bw}
                height={Math.max(h, d.value ? 2 : 0)}
                rx="1.5"
                fill={highlightLast && i === data.length - 1 ? "var(--ink)" : color}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              {i % every === 0 && (
                <text x={cx} y={height - 8} textAnchor="middle">
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function HBarList({ items, color = "var(--stamp)", empty = "Nothing to show yet." }) {
  if (!items.length) return <p className="text-sm muted">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  return (
    <ul className="m-0 list-none space-y-3.5 p-0">
      {items.map((item) => (
        <li key={item.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
            <span className="min-w-0 truncate font-semibold">{item.label}</span>
            <span className="tabular shrink-0">
              {fmtNumber(item.value)}
              <span className="ml-1.5 muted">{Math.round((item.value / total) * 100)}%</span>
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(item.value / max) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const SEGMENTS = ["#1f3fd1", "#1e2530", "#9c7442", "#b3342a"];

export function StackBar({ items }) {
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  return (
    <div>
      <div className="flex h-5 overflow-hidden rounded-[2px] border-[1.5px]" style={{ borderColor: "var(--ink)" }} role="img"
        aria-label={items.map((i) => `${i.label} ${Math.round((i.value / total) * 100)}%`).join(", ")}>
        {items.map((item, i) => (
          <div key={item.label} style={{ width: `${(item.value / total) * 100}%`, background: SEGMENTS[i % SEGMENTS.length] }} />
        ))}
      </div>
      <ul className="m-0 mt-4 list-none space-y-2.5 p-0">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center justify-between gap-3 text-[14px]">
            <span className="flex items-center gap-2.5 font-semibold">
              <span className="h-3 w-3 rounded-[2px]" style={{ background: SEGMENTS[i % SEGMENTS.length] }} />
              {item.label}
            </span>
            <span className="tabular">
              {fmtNumber(item.value)}
              <span className="ml-1.5 muted">{Math.round((item.value / total) * 100)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
