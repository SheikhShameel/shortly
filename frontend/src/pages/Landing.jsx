import { Link } from "react-router-dom";
import { Link2, Zap, Shield, Activity, Server, ArrowRight } from "lucide-react";

const features = [
  { icon: Zap, title: "Redis-backed redirects", body: "Cache-aside lookups keep hot links in memory, so most redirects never reach PostgreSQL." },
  { icon: Shield, title: "Token bucket rate limiting", body: "An atomic Redis Lua script enforces per-key limits identically across every app instance." },
  { icon: Activity, title: "Async click analytics", body: "Clicks are published to Kafka and aggregated by a consumer. The redirect never waits." },
  { icon: Server, title: "Horizontally scaled", body: "Two stateless Spring Boot instances behind Nginx. State lives in Postgres and Redis." },
];

const stack = ["Java 21", "Spring Boot 4", "PostgreSQL 16", "Redis 7", "Apache Kafka", "Nginx", "Docker Compose", "k6"];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#1d2940]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#347ff7]"><Link2 size={18} /></span>
            <span className="font-display text-lg font-bold">Shortly</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#architecture" className="hidden text-sm font-semibold text-[#8090aa] hover:text-white sm:inline">Architecture</a>
            <Link to="/app" className="btn-primary">Open dashboard <ArrowRight size={16} /></Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 lg:py-28">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#1d2940] bg-[#0b1220] px-3.5 py-1.5 text-xs font-bold text-[#5596ff]">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Two instances running behind Nginx
        </p>
        <h1 className="font-display max-w-3xl text-5xl font-bold leading-[1.05] sm:text-6xl lg:text-7xl">
          Short links built like<span className="text-[#5596ff]"> a production system.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-[#93a4bd]">
          Base62 code generation, Redis caching, token-bucket rate limiting and
          Kafka-driven analytics. Every design decision is measured and documented.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link to="/app" className="btn-primary px-5 py-3">Create a short link <ArrowRight size={16} /></Link>
          <a href="#architecture" className="btn-secondary px-5 py-3">How it works</a>
        </div>
        <div className="mt-14 flex flex-wrap gap-2">
          {stack.map((item) => (
            <span key={item} className="rounded-lg border border-[#1d2940] bg-[#0b1220] px-3 py-1.5 text-xs font-semibold text-[#8090aa]">{item}</span>
          ))}
        </div>
      </section>

      <section id="architecture" className="border-t border-[#1d2940] bg-[#060a12]">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">What is under the hood</h2>
          <p className="mt-3 max-w-2xl text-[#93a4bd]">
            The interesting part of a URL shortener is not shortening URLs. It is keeping the redirect fast as traffic grows.
          </p>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, body }) => (
              <article key={title} className="surface p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#347ff7]/12"><Icon size={20} className="text-[#5596ff]" /></span>
                <h3 className="font-display mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#93a4bd]">{body}</p>
              </article>
            ))}
          </div>
          <div className="surface mt-5 overflow-x-auto p-6">
            <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.12em] text-[#8090aa]">Request flow</h3>
            <pre className="font-mono text-xs leading-relaxed text-[#93a4bd] sm:text-sm">{`Client  →  Nginx  →  app1 / app2
                        │
            ┌───────────┼───────────┐
            ▼           ▼           ▼
          Redis    PostgreSQL     Kafka
        (cache +   (source of   (click events)
       rate limit)    truth)         │
                                     ▼
                            analytics consumer`}</pre>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1d2940]">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <p className="text-sm text-[#8090aa]">Shortly, built by Shaik Shameel</p>
        </div>
      </footer>
    </div>
  );
}
