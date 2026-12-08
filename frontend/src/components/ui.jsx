import { Link2 } from "lucide-react";
import { Link } from "react-router-dom";

export function Logo({ to = "/", dark = false }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 no-underline" aria-label="Shortly home">
      <span
        className="grid h-9 w-9 place-items-center rounded-[3px] text-white"
        style={{ background: "var(--stamp)", transform: "rotate(-4deg)", boxShadow: "0 3px 0 var(--stamp-dark)" }}
      >
        <Link2 size={19} strokeWidth={2.4} />
      </span>
      <span className="display text-[1.9rem]" style={{ color: dark ? "var(--paper)" : "var(--ink)" }}>
        Shortly
      </span>
    </Link>
  );
}

/* Deterministic barcode: every short code prints its own bars */
export function Barcode({ value, height = 40, className = "" }) {
  const bars = [];
  let x = 0;
  const put = (w, dark) => {
    if (dark) bars.push({ x, w });
    x += w;
  };
  put(2, true); put(1, false); put(1, true); put(2, false);
  [...value].forEach((ch) => {
    const code = ch.charCodeAt(0);
    for (let i = 0; i < 5; i++) put(((code >> i) & 1) + 1, i % 2 === 0);
    put(2, false);
  });
  put(1, true); put(1, false); put(2, true);
  return (
    <svg
      viewBox={`0 0 ${x} 10`}
      preserveAspectRatio="none"
      width="100%"
      height={height}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="10" fill="var(--ink)" />
      ))}
    </svg>
  );
}

export function Stamp({ tone = "blue", small = false, className = "", children, style }) {
  return (
    <span className={`stamp stamp-${tone} ${small ? "stamp-sm" : ""} ${className}`} style={style}>
      {children}
    </span>
  );
}

export function PageHeader({ title, children, actions }) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display text-[3.4rem] sm:text-[4.2rem]" style={{ color: "var(--ink)" }}>
          {title}
        </h1>
        {children && <p className="mt-2 max-w-2xl text-[1.02rem] leading-relaxed on-kraft-soft">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

/* A single sheet split by perforation lines, one cell per metric */
export function Manifest({ items }) {
  return (
    <section className="sheet mb-6 overflow-hidden" aria-label="Key figures">
      <div className="flute" />
      <dl className="grid grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="manifest-cell px-5 py-5">
            <dt className="text-[13.5px] font-semibold muted">{item.label}</dt>
            <dd className="display tabular mt-1 text-[2.8rem] sm:text-[3.2rem]">{item.value}</dd>
            {item.note && <dd className="m-0 mt-0.5 text-[13px] muted">{item.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Panel({ title, note, actions, className = "", children }) {
  return (
    <section className={`sheet p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="display text-[1.75rem]">{title}</h2>
          {note && <p className="mt-1 text-[13.5px] muted">{note}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function OpenBox({ size = 96 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M12 38l36-14 36 14-36 14-36-14z" fill="#d4b27f" stroke="#1e2530" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M12 38v34l36 14V52L12 38zM84 38v34L48 86V52l36-14z" fill="#c29b64" stroke="#1e2530" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M12 38L2 28l30-10 16 6M84 38l10-10-30-10-16 6" stroke="#1e2530" strokeWidth="2.5" strokeLinejoin="round" fill="#d4b27f" />
      <path d="M48 52v34" stroke="#1e2530" strokeWidth="2.5" />
    </svg>
  );
}
