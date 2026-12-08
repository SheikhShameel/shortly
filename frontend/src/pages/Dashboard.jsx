import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, BarChart3, Check, Copy, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { createShortUrl, fetchAnalytics } from "../lib/api";
import { addLink, addSampleLinks, getApiKey, getLinks, removeSampleLinks, updateLink, useApiKey, useLinks } from "../lib/storage";
import { ago, fmtNumber, hostOf, linkStatus } from "../lib/format";
import { buildSampleLinks } from "../lib/insights";
import { Barcode, Manifest, OpenBox, PageHeader, Panel, Stamp } from "../components/ui";
import { BarChart, HBarList } from "../components/Charts";

const FILTERS = [
  ["all", "All"],
  ["active", "Active"],
  ["expiring", "Expiring"],
  ["expired", "Expired"],
];

export default function Dashboard() {
  const navigate = useNavigate();
  const apiKey = useApiKey();
  const links = useLinks();

  const [form, setForm] = useState({ longUrl: "", customAlias: "", expiresInDays: "" });
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");
  const [sync, setSync] = useState({ running: false, done: 0, total: 0, error: "" });
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");

  const hasSample = links.some((l) => l.sample);

  const summary = useMemo(() => {
    const statuses = links.map((l) => linkStatus(l).key);
    return {
      total: links.length,
      clicks: links.reduce((a, l) => a + (l.clicks || 0), 0),
      active: statuses.filter((s) => s !== "expired").length,
      expiring: statuses.filter((s) => s === "expiring").length,
      expired: statuses.filter((s) => s === "expired").length,
    };
  }, [links]);

  const createdByDay = useMemo(() => {
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({ date: d, label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: 0 });
    }
    links.forEach((l) => {
      const c = new Date(l.createdAt);
      c.setHours(0, 0, 0, 0);
      const slot = days.find((d) => d.date.getTime() === c.getTime());
      if (slot) slot.value += 1;
    });
    return days;
  }, [links]);

  const topLinks = useMemo(
    () =>
      [...links]
        .filter((l) => l.clicks > 0)
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 5)
        .map((l) => ({ label: `/${l.shortCode}`, value: l.clicks })),
    [links]
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = links.filter((l) => {
      if (filter !== "all" && linkStatus(l).key !== filter) return false;
      return !q || l.shortCode.toLowerCase().includes(q) || l.longUrl.toLowerCase().includes(q);
    });
    rows.sort((a, b) =>
      sort === "clicks" ? (b.clicks || 0) - (a.clicks || 0) : new Date(b.createdAt) - new Date(a.createdAt)
    );
    return rows;
  }, [links, filter, query, sort]);

  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setCreated(null);
    const key = getApiKey();
    if (!key) return setError("Add an API key on the API key page before creating links.");
    if (!form.longUrl.trim()) return setError("Enter a destination URL.");

    setCreating(true);
    try {
      const link = await createShortUrl(form, key);
      addLink({ ...link, clicks: 0, lastClicked: null });
      setCreated(link);
      setForm({ longUrl: "", customAlias: "", expiresInDays: "" });
    } catch (e) {
      setError(e.status === 429 ? "Rate limit reached. Wait a few seconds, then try again." : e.message);
    } finally {
      setCreating(false);
    }
  }

  async function copy(link) {
    try {
      await navigator.clipboard.writeText(link.shortUrl);
      setCopied(link.shortCode);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Copy failed. Select the link and copy it manually.");
    }
  }

  async function syncClicks() {
    const key = getApiKey();
    if (!key) return setSync({ running: false, done: 0, total: 0, error: "Add an API key first." });
    const targets = getLinks().filter((l) => !l.sample).slice(0, 15);
    if (!targets.length) {
      return setSync({ running: false, done: 0, total: 0, error: "No live links to sync. Create a link first." });
    }
    setSync({ running: true, done: 0, total: targets.length, error: "" });
    for (let i = 0; i < targets.length; i++) {
      try {
        const d = await fetchAnalytics(targets[i].shortCode, key);
        updateLink(targets[i].shortCode, {
          clicks: d.totalClicks,
          lastClicked: d.lastClicked || null,
          syncedAt: new Date().toISOString(),
        });
      } catch (e) {
        if (e.status !== 404) {
          const message = e.status === 429 ? "Rate limit reached. Wait a moment, then sync again." : e.message;
          return setSync({ running: false, done: i, total: targets.length, error: message });
        }
      }
      setSync((s) => ({ ...s, done: i + 1 }));
    }
    setSync((s) => ({ ...s, running: false }));
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <button className="btn" onClick={syncClicks} disabled={sync.running}>
              {sync.running ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
              {sync.running ? `Syncing ${sync.done} of ${sync.total}` : "Sync clicks"}
            </button>
            <button className="btn btn-primary" onClick={() => document.getElementById("longUrl")?.focus()}>
              <Plus size={16} /> New link
            </button>
          </>
        }
      >
        Create links, watch clicks arrive, and keep an eye on what is about to expire.
      </PageHeader>

      {!apiKey && (
        <div className="notice notice-warn mb-6 flex items-start gap-3" role="status">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p className="m-0">
            Creating links and syncing clicks need an API key.{" "}
            <button className="font-bold underline" onClick={() => navigate("/app/settings")}>
              Generate one
            </button>
            .
          </p>
        </div>
      )}
      {sync.error && <div className="notice notice-error mb-6" role="alert">{sync.error}</div>}

      <Manifest
        items={[
          { label: "Links created", value: fmtNumber(summary.total), note: `${summary.expired} expired` },
          { label: "Total clicks", value: fmtNumber(summary.clicks), note: summary.clicks ? "From last sync" : "Sync to load" },
          { label: "Active links", value: fmtNumber(summary.active) },
          { label: "Expiring in 7 days", value: fmtNumber(summary.expiring), note: summary.expiring ? "Needs a look" : "All clear" },
        ]}
      />

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section className="sheet relative p-5 pt-8 sm:p-6 sm:pt-8" aria-labelledby="create-title">
          <span className="tape" style={{ top: -12, left: 28, transform: "rotate(-4deg)" }} />
          <h2 id="create-title" className="display text-[1.9rem]">Create a short link</h2>
          <p className="mt-1 mb-5 text-[14px] muted">The alias and expiry are optional. Redirects stay public.</p>

          <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
            <div>
              <label className="label" htmlFor="longUrl">Destination URL</label>
              <input id="longUrl" className="field" type="url" placeholder="https://example.com/long/page"
                value={form.longUrl} onChange={setField("longUrl")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="customAlias">Custom alias</label>
                <input id="customAlias" className="field" placeholder="my-repo" minLength={3} maxLength={20}
                  value={form.customAlias} onChange={setField("customAlias")} />
                <p className="hint">3 to 20 characters</p>
              </div>
              <div>
                <label className="label" htmlFor="expiresInDays">Expires after (days)</label>
                <input id="expiresInDays" className="field" type="number" placeholder="30" min={1} max={3650}
                  value={form.expiresInDays} onChange={setField("expiresInDays")} />
                <p className="hint">Leave empty to never expire</p>
              </div>
            </div>

            {error && <div className="notice notice-error" role="alert">{error}</div>}

            <div>
              <button className="btn btn-primary btn-lg" disabled={creating || !apiKey}>
                {creating ? <Loader2 size={17} className="animate-spin" /> : <Plus size={17} />}
                {creating ? "Creating" : "Create short link"}
              </button>
            </div>
          </form>

          {created && (
            <div className="mt-6" role="status">
              <hr className="perf" />
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="m-0 text-[13px] font-semibold" style={{ color: "var(--green)" }}>Link created</p>
                  <p className="code m-0 mt-1 break-all text-[1.05rem]">{created.shortUrl}</p>
                </div>
                <div className="flex gap-2">
                  <button className="btn btn-sm" onClick={() => copy(created)}>
                    {copied === created.shortCode ? <Check size={15} /> : <Copy size={15} />}
                    {copied === created.shortCode ? "Copied" : "Copy"}
                  </button>
                  <button className="btn btn-sm" onClick={() => navigate(`/app/analytics?code=${created.shortCode}`)}>
                    <BarChart3 size={15} /> Stats
                  </button>
                </div>
              </div>
              <div className="mt-4"><Barcode value={created.shortCode} height={34} /></div>
            </div>
          )}
        </section>

        <div className="grid gap-6">
          <Panel title="Links created" note="Last 14 days">
            <BarChart data={createdByDay} unit={summary.total === 1 ? "link" : "links"} height={200} width={420} labelEvery={3} highlightLast />
          </Panel>
          <Panel title="Top links by clicks" note={topLinks.length ? "From last sync" : undefined}>
            <HBarList items={topLinks} empty="No click data yet. Select Sync clicks once your links have traffic." />
          </Panel>
        </div>
      </div>

      <section className="sheet overflow-hidden" aria-labelledby="ledger-title">
        <div className="flute" />
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="ledger-title" className="display text-[2rem]">Your links</h2>
              <p className="mt-1 text-[13.5px] muted">Saved in this browser. {fmtNumber(visible.length)} shown.</p>
            </div>
            {hasSample && (
              <button className="btn btn-sm" onClick={removeSampleLinks}>
                <Trash2 size={14} /> Remove sample links
              </button>
            )}
          </div>

          {links.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
                <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 muted" aria-hidden="true" />
                <input className="field" style={{ paddingLeft: 36 }} placeholder="Search code or URL" aria-label="Search links"
                  value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                {FILTERS.map(([key, label]) => (
                  <button key={key} className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                    {label}
                  </button>
                ))}
              </div>
              <label className="ml-auto flex items-center gap-2 text-[13px] font-semibold">
                Sort
                <select className="field !min-h-[34px] !w-auto !py-1" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Newest</option>
                  <option value="clicks">Most clicks</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {links.length === 0 ? (
          <div className="flex flex-col items-center px-6 pt-4 pb-14 text-center">
            <OpenBox />
            <p className="display mt-4 text-[1.8rem]">No links yet</p>
            <p className="mt-1 max-w-md text-[14.5px] muted">
              Create your first link with the form above. To preview how the dashboard looks with traffic, load sample links.
            </p>
            <button className="btn mt-5" onClick={() => addSampleLinks(buildSampleLinks())}>Load sample links</button>
          </div>
        ) : visible.length === 0 ? (
          <p className="px-6 pb-10 text-center text-[14.5px] muted">No links match this filter.</p>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1fr)_90px_110px_170px] gap-4 border-y-2 border-dashed px-6 py-2.5 text-[13px] font-semibold muted lg:grid"
              style={{ borderColor: "rgba(30,37,48,.25)" }}>
              <span>Link</span><span className="text-right">Clicks</span><span>Status</span><span />
            </div>
            <ul className="divide-perf m-0 list-none p-0" style={{ borderTop: "2px dashed rgba(30,37,48,.25)" }}>
              {visible.map((link) => {
                const status = linkStatus(link);
                return (
                  <li key={link.shortCode} className="grid items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_90px_110px_170px]">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="hidden w-16 shrink-0 sm:block"><Barcode value={link.shortCode} height={34} /></div>
                      <div className="min-w-0">
                        {link.sample ? (
                          <span className="code text-[1.02rem]">/{link.shortCode}</span>
                        ) : (
                          <a href={link.shortUrl} target="_blank" rel="noreferrer" className="code text-[1.02rem] underline-offset-4 hover:underline" style={{ color: "var(--stamp)" }}>
                            /{link.shortCode}
                          </a>
                        )}
                        <p className="m-0 mt-0.5 truncate text-[14px]">{hostOf(link.longUrl)}</p>
                        <p className="m-0 mt-0.5 text-[12.5px] muted">Created {ago(link.createdAt)}</p>
                      </div>
                    </div>
                    <p className="tabular m-0 text-[1.05rem] font-bold lg:text-right">
                      {link.clicks == null ? "n/a" : fmtNumber(link.clicks)}
                      <span className="ml-1.5 text-[13px] font-medium muted lg:hidden">clicks</span>
                    </p>
                    <div><Stamp tone={status.tone} small>{status.label}</Stamp></div>
                    <div className="flex gap-2 lg:justify-end">
                      <button className="btn btn-sm" onClick={() => copy(link)} aria-label={`Copy link for ${link.shortCode}`}>
                        {copied === link.shortCode ? <Check size={14} /> : <Copy size={14} />}
                        {copied === link.shortCode ? "Copied" : "Copy"}
                      </button>
                      <button className="btn btn-sm" onClick={() => navigate(`/app/analytics?code=${link.shortCode}`)}>
                        <BarChart3 size={14} /> Stats
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
