import { Link } from "react-router-dom";
import { Activity, ArrowRight, Server, Shield, Zap } from "lucide-react";
import { Barcode, Logo, Stamp } from "../components/ui";

const figures = [
  { value: "686", unit: "redirects per second", note: "Sustained for 90 seconds" },
  { value: "491 ms", unit: "p95 latency", note: "With 200 virtual users" },
  { value: "0", unit: "failed requests", note: "Out of 61,733" },
  { value: "2", unit: "app instances", note: "Behind one Nginx" },
];

const parts = [
  { icon: Zap, title: "Redis cache-aside redirects", body: "Hot links are served from memory, so most redirects never reach PostgreSQL." },
  { icon: Shield, title: "Token bucket rate limiting", body: "An atomic Lua script in Redis enforces the same limit on every app instance." },
  { icon: Activity, title: "Async click analytics", body: "Each click is published to Kafka and counted by a consumer. The redirect never waits for it." },
  { icon: Server, title: "Stateless and scaled out", body: "Two Spring Boot instances share state through PostgreSQL and Redis." },
];

const journey = [
  ["Nginx", "Picks one of the two app instances."],
  ["Redis", "Looks the short code up. A hit skips the database."],
  ["PostgreSQL", "On a miss, reads the link and refills the cache."],
  ["302 redirect", "The visitor is sent to the destination."],
  ["Kafka", "A click event is published. A consumer adds it to the totals."],
];

const stack = ["Java 21", "Spring Boot 4", "PostgreSQL 16", "Redis 7", "Apache Kafka", "Nginx", "Docker Compose", "k6"];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header>
        <div className="mx-auto flex max-w-[1160px] items-center justify-between px-6 py-5">
          <Logo />
          <nav className="flex items-center gap-5" aria-label="Main">
            <a href="#performance" className="hidden text-[15px] font-semibold sm:inline" style={{ color: "var(--ink)" }}>Performance</a>
            <a href="#how" className="hidden text-[15px] font-semibold sm:inline" style={{ color: "var(--ink)" }}>How it works</a>
            <Link to="/app" className="btn btn-primary">Open dashboard</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-[1160px] items-center gap-12 px-6 pt-10 pb-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:pt-16 lg:pb-28">
        <div>
          <h1 className="display text-[4.4rem] sm:text-[6rem] lg:text-[7.2rem]" style={{ color: "var(--ink)" }}>
            Short links you can track like parcels.
          </h1>
          <p className="mt-7 max-w-[34rem] text-[1.15rem] leading-8 on-kraft-soft">
            Create a link, send it anywhere, and watch every click arrive. Redis, Kafka and PostgreSQL keep redirects fast while the numbers stay accurate.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/app" className="btn btn-primary btn-lg">Create a short link <ArrowRight size={18} /></Link>
            <a href="#how" className="btn btn-lg">See how it works</a>
          </div>
        </div>

        {/* The label: the one memorable object on the page */}
        <div className="relative mx-auto w-full max-w-[460px]" style={{ transform: "rotate(2deg)" }}>
          <span className="tape" style={{ top: -14, left: "50%", marginLeft: -52, transform: "rotate(-3deg)" }} />
          <div className="sheet overflow-hidden">
            <div className="flex items-center justify-between px-6 py-3" style={{ background: "var(--ink)", color: "var(--paper)" }}>
              <span className="display text-[1.5rem]">Shortly</span>
              <span className="text-[13px] font-semibold" style={{ color: "rgba(245,240,225,.8)" }}>Short link label</span>
            </div>
            <div className="px-6 pt-6 pb-5">
              <p className="m-0 text-[13px] font-semibold muted">Tracking code</p>
              <p className="code m-0 text-[3.6rem] leading-none sm:text-[4.4rem]">/q7Zr2k</p>
              <div className="mt-4"><Barcode value="q7Zr2k" height={64} /></div>
            </div>
            <hr className="perf" />
            <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-4 px-6 py-5">
              <div className="col-span-2">
                <dt className="text-[13px] font-semibold muted">Destination</dt>
                <dd className="m-0 truncate text-[15px]">docs.example.com/releases/launch-notes</dd>
              </div>
              <div>
                <dt className="text-[13px] font-semibold muted">Clicks</dt>
                <dd className="display tabular m-0 text-[2.4rem]">12,408</dd>
              </div>
              <div>
                <dt className="text-[13px] font-semibold muted">Expires</dt>
                <dd className="display m-0 text-[2.4rem]">In 30 days</dd>
              </div>
            </dl>
          </div>
          <Stamp tone="blue" className="stamp-hero" style={{ position: "absolute", right: -16, bottom: 168, fontSize: "1.9rem", padding: "0.05em 0.6em", background: "rgba(245,240,225,.55)" }}>
            Active
          </Stamp>
        </div>
      </section>

      <section id="performance" className="mx-auto max-w-[1160px] px-6 pb-24" aria-labelledby="perf-title">
        <div className="sheet overflow-hidden">
          <div className="flute" />
          <div className="px-6 pt-6 sm:px-8">
            <h2 id="perf-title" className="display text-[2.4rem]">Measured, not promised</h2>
            <p className="mt-1 text-[14.5px] muted">Results from the k6 redirect test in the repository: up to 200 virtual users for 90 seconds.</p>
          </div>
          <dl className="m-0 mt-4 grid grid-cols-2 lg:grid-cols-4">
            {figures.map((f, i) => (
              <div key={f.unit} className="px-6 py-6 sm:px-8"
                style={{ borderTop: "2px dashed rgba(30,37,48,.25)", borderLeft: i % 2 ? "2px dashed rgba(30,37,48,.25)" : "none" }}>
                <dd className="display tabular m-0 text-[3.2rem] sm:text-[3.8rem]">{f.value}</dd>
                <dt className="text-[15px] font-semibold">{f.unit}</dt>
                <dd className="m-0 mt-0.5 text-[13px] muted">{f.note}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="how" className="box-side on-box">
        <div className="mx-auto grid max-w-[1160px] gap-14 px-6 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h2 className="display text-[3.2rem] sm:text-[4.2rem]">The interesting part is the redirect.</h2>
            <p className="mt-5 max-w-[32rem] text-[1.05rem] leading-8" style={{ color: "rgba(245,240,225,.88)" }}>
              Shortening a URL is easy. Keeping every click fast and counted as traffic grows is the real work, so the redirect path does as little as possible.
            </p>
            <ul className="m-0 mt-10 list-none space-y-6 p-0">
              {parts.map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[3px]" style={{ background: "var(--paper)", color: "var(--ink)" }}>
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="m-0 text-[1.05rem] font-bold">{title}</h3>
                    <p className="m-0 mt-1 text-[14.5px] leading-relaxed" style={{ color: "rgba(245,240,225,.82)" }}>{body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="sheet h-fit p-6 sm:p-8">
            <h3 className="display text-[1.9rem]">What happens to one click</h3>
            <ol className="m-0 mt-5 list-none p-0">
              {journey.map(([name, body], i) => (
                <li key={name} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < journey.length - 1 && <span className="absolute top-9 bottom-0 left-[15px] border-l-2 border-dashed" style={{ borderColor: "rgba(30,37,48,.4)" }} />}
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-[14px] font-bold" style={{ borderColor: "var(--ink)", background: "var(--paper-light)" }}>
                    {i + 1}
                  </span>
                  <div>
                    <p className="m-0 text-[1.02rem] font-bold">{name}</p>
                    <p className="m-0 mt-0.5 text-[14.5px] muted">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="flute" />
      </section>

      <footer>
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-4 px-6 py-8">
          <p className="m-0 text-[14px] font-semibold on-kraft-soft">Shortly, built by Shaik Shameel</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {stack.map((s) => (
              <li key={s} className="chip" style={{ minHeight: 28, fontSize: 12.5, background: "rgba(251,248,238,.7)" }}>{s}</li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
