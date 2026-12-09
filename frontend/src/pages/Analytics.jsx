import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, Check, Copy, ExternalLink, Eye, EyeOff, Loader2, RefreshCw, Search } from "lucide-react";
import { fetchAnalytics } from "../lib/api";
import { getApiKey, getLinks, updateLink, useApiKey, useLinks } from "../lib/storage";
import { ago, fmtDate, fmtDateTime, fmtNumber, hostOf, linkStatus } from "../lib/format";
import { buildBreakdown } from "../lib/insights";
import { Barcode, Manifest, OpenBox, PageHeader, Panel, Stamp } from "../components/ui";
import { AreaChart, BarChart, HBarList, StackBar } from "../components/Charts";

export default function Analytics() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const links = useLinks();
  const apiKey = useApiKey();

  const code = params.get("code") || "";
  const [input, setInput] = useState(code);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [showSample, setShowSample] = useState(true);
  const [copied, setCopied] = useState(false);

  const local = links.find((l) => l.shortCode === code);

  useEffect(() => {
    setInput(code);
    setError("");
    if (!code) {
      setData(null);
      return;
    }
    const stored = getLinks().find((l) => l.shortCode === code);
    if (stored?.sample) {
      setData({ shortCode: stored.shortCode, longUrl: stored.longUrl, totalClicks: stored.clicks || 0, lastClicked: stored.lastClicked, createdAt: stored.createdAt });
      return;
    }
    const key = getApiKey();
    if (!key) {
      setData(null);
      setError("Add an API key on the API key page to load analytics.");
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchAnalytics(code, key)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        updateLink(code, { clicks: d.totalClicks, lastClicked: d.lastClicked || null, syncedAt: new Date().toISOString() });
      })
      .catch((e) => {
        if (cancelled) return;
        setData(null);
        setError(e.status === 404 ? `No link found for "${code}".` : e.status === 429 ? "Rate limit reached. Wait a moment, then try again." : e.message);
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [code, reload]);

  function submit(e) {
    e.preventDefault();
    const next = input.trim().replace(/^\/+/, "");
    if (!next) return setError("Enter a short code.");
    if (next === code) setReload((n) => n + 1);
    else setParams({ code: next });
  }

  const stats = useMemo(() => {
    if (!data) return null;
    const created = new Date(data.createdAt);
    const ageDays = Math.max(1, Math.ceil((Date.now() - created.getTime()) / 864e5));
    return { ageDays, perDay: data.totalClicks / ageDays };
  }, [data]);

  const breakdown = useMemo(
    () => (data ? buildBreakdown({ shortCode: data.shortCode, clicks: data.totalClicks, createdAt: data.createdAt }) : null),
    [data]
  );

  const status = local ? linkStatus(local) : null;

  async function copyShort() {
    if (!local) return;
    try {
      await navigator.clipboard.writeText(local.shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div>
      <PageHeader title="Analytics">
        Look up any short code. Totals come straight from the API; Kafka updates them a moment after each click.
      </PageHeader>

      <section className="sheet mb-6 p-5 sm:p-6" aria-label="Find a link">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="shortCode">Short code</label>
            <input id="shortCode" className="field code" placeholder="launch-notes" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>
          <button className="btn btn-primary" disabled={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            {loading ? "Loading" : "Get analytics"}
          </button>
        </form>
        {links.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[13px] font-semibold muted">Your links</span>
            {links.slice(0, 8).map((l) => (
              <button key={l.shortCode} className="chip code" aria-pressed={l.shortCode === code} onClick={() => setParams({ code: l.shortCode })}>
                /{l.shortCode}
              </button>
            ))}
          </div>
        )}
        {error && (
          <div className="notice notice-error mt-4 flex items-start gap-3" role="alert">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {!apiKey && !links.some((l) => l.sample) && (
          <div className="notice notice-warn mt-4">Analytics requests are protected by your API key.</div>
        )}
      </section>

      {!code && !loading && (
        links.length === 0 ? (
          <section className="sheet flex flex-col items-center px-6 py-14 text-center">
            <OpenBox />
            <p className="display mt-4 text-[1.8rem]">Nothing to analyse yet</p>
            <p className="mt-1 max-w-md text-[14.5px] muted">Create a link on the dashboard, or load sample links there to preview this page.</p>
            <button className="btn mt-5" onClick={() => navigate("/app")}>Go to dashboard</button>
          </section>
        ) : (
          <section aria-label="Pick a link" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {links.slice(0, 9).map((l) => (
              <button key={l.shortCode} onClick={() => setParams({ code: l.shortCode })}
                className="sheet p-5 text-left transition-transform hover:-translate-y-0.5" style={{ border: 0 }}>
                <p className="code m-0 text-[1.1rem]">/{l.shortCode}</p>
                <p className="m-0 mt-0.5 truncate text-[13.5px] muted">{hostOf(l.longUrl)}</p>
                <div className="my-3"><Barcode value={l.shortCode} height={30} /></div>
                <p className="display tabular m-0 text-[2.2rem]">
                  {l.clicks == null ? "n/a" : fmtNumber(l.clicks)}
                  <span className="ml-2 text-[14px] font-medium muted" style={{ fontFamily: "var(--font-body)" }}>clicks</span>
                </p>
              </button>
            ))}
          </section>
        )
      )}

      {loading && !data && <p className="text-center text-[15px] on-kraft-soft" role="status">Loading analytics</p>}

      {data && stats && (
        <>
          <section className="sheet relative mb-6 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-6" style={{ background: "var(--ink)", color: "var(--paper)" }}>
              <span className="display text-[1.35rem]">Link label</span>
              {status && <Stamp tone={status.tone} small style={{ color: status.tone === "green" ? "#8fe0ae" : status.tone === "red" ? "#ff9d92" : "#f0c36a" }}>{status.label}</Stamp>}
            </div>
            <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(220px,300px)] md:items-center">
              <div className="min-w-0">
                <p className="m-0 text-[13px] font-semibold muted">Tracking code</p>
                <p className="code m-0 break-all text-[2.3rem] leading-tight sm:text-[2.9rem]">/{data.shortCode}</p>
                <p className="m-0 mt-3 text-[13px] font-semibold muted">Destination</p>
                <p className="m-0 break-all text-[15px]">{data.longUrl}</p>
              </div>
              <div>
                <Barcode value={data.shortCode} height={72} />
                <div className="mt-4 flex flex-wrap gap-2 md:justify-end">
                  {local && !local.sample && (
                    <button className="btn btn-sm" onClick={copyShort}>
                      {copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy link"}
                    </button>
                  )}
                  {!local?.sample && (
                    <a className="btn btn-sm" href={`/backend/${data.shortCode}`} target="_blank" rel="noreferrer">
                      <ExternalLink size={14} /> Open
                    </a>
                  )}
                  <button className="btn btn-sm" onClick={() => setReload((n) => n + 1)} disabled={loading}>
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
                  </button>
                </div>
              </div>
            </div>
          </section>

          <Manifest
            items={[
              { label: "Total clicks", value: fmtNumber(data.totalClicks) },
              { label: "Clicks per day", value: stats.perDay >= 10 ? fmtNumber(stats.perDay) : stats.perDay.toFixed(1), note: `Over ${stats.ageDays} ${stats.ageDays === 1 ? "day" : "days"}` },
              { label: "Last click", value: <span className="text-[1.7rem] sm:text-[2rem]">{data.lastClicked ? ago(data.lastClicked) : "Never"}</span>, note: data.lastClicked ? fmtDateTime(data.lastClicked) : "No clicks yet" },
              { label: "Created", value: <span className="text-[1.7rem] sm:text-[2rem]">{fmtDate(data.createdAt)}</span>, note: local?.expiresAt ? `Expires ${fmtDate(local.expiresAt)}` : "Never expires" },
            ]}
          />

          {!breakdown ? (
            <section className="sheet flex flex-col items-center px-6 py-12 text-center">
              <OpenBox size={80} />
              <p className="display mt-3 text-[1.7rem]">No clicks recorded yet</p>
              <p className="mt-1 max-w-md text-[14.5px] muted">Open the short link in a new tab. The count updates a second or two after the redirect.</p>
            </section>
          ) : (
            <>
              <div className="sheet mb-6 flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <Stamp tone="red" small>Sample split</Stamp>
                  <p className="m-0 min-w-[240px] flex-1 text-[14px] leading-relaxed">
                    The click total above is live. Timeline, referrers, devices, countries and hours are illustrative until the API exposes click-level data.
                  </p>
                </div>
                <button className="btn btn-sm" onClick={() => setShowSample((v) => !v)}>
                  {showSample ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showSample ? "Hide sample charts" : "Show sample charts"}
                </button>
              </div>

              {showSample && (
                <div className="grid gap-6">
                  <Panel title="Clicks over time" note="Last 30 days">
                    <AreaChart data={breakdown.timeline} />
                  </Panel>
                  <div className="grid gap-6 md:grid-cols-2">
                    <Panel title="Top referrers" note="Where visitors came from"><HBarList items={breakdown.referrers} /></Panel>
                    <Panel title="Devices"><StackBar items={breakdown.devices} /></Panel>
                    <Panel title="Countries"><HBarList items={breakdown.countries} color="var(--ink)" /></Panel>
                    <Panel title="Busiest hours" note="Local time of the click">
                      <BarChart data={breakdown.hours} unit="clicks" height={230} width={420} labelEvery={4} color="#9c7442" />
                    </Panel>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
