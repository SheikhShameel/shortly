import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MousePointerClick,
  Plus,
  Sparkles,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createShortUrl } from "../lib/api";
import { addLink, getApiKey, getLinks } from "../lib/storage";

export default function Dashboard() {
  const navigate = useNavigate();

  const [apiKey, setApiKey] = useState(getApiKey());
  const [links, setLinks] = useState(getLinks());
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    longUrl: "",
    customAlias: "",
    expiresInDays: "",
  });

  useEffect(() => {
    setApiKey(getApiKey());
    setLinks(getLinks());
  }, []);

  const stats = useMemo(() => {
    const activeLinks = links.filter((link) => {
      if (!link.expiresAt) return true;
      return new Date(link.expiresAt) > new Date();
    }).length;

    const expiringLinks = links.filter((link) => link.expiresAt).length;

    return [
      {
        label: "Links created",
        value: links.length,
        icon: Link2,
      },
      {
        label: "Active links",
        value: activeLinks,
        icon: MousePointerClick,
      },
      {
        label: "With expiry",
        value: expiringLinks,
        icon: Clock,
      },
    ];
  }, [links]);

  function updateField(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setMessage("");
    setError("");

    const latestKey = getApiKey();
    setApiKey(latestKey);

    if (!latestKey) {
      setError("Generate an API key first from the API key page.");
      return;
    }

    if (!form.longUrl.trim()) {
      setError("Enter a destination URL.");
      return;
    }

    setLoading(true);

    try {
      const createdLink = await createShortUrl(form, latestKey);
      const updatedLinks = addLink(createdLink);

      setLinks(updatedLinks);
      setForm({
        longUrl: "",
        customAlias: "",
        expiresInDays: "",
      });

      setMessage(`Created ${createdLink.shortUrl}`);
    } catch (requestError) {
      if (requestError.status === 429) {
        setError("Rate limit reached. Wait a few seconds and try again.");
      } else {
        setError(requestError.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function copyLink(link) {
    await navigator.clipboard.writeText(link.shortUrl);
    setCopiedCode(link.shortCode);
    setTimeout(() => setCopiedCode(""), 1800);
  }

  return (
    <div>
      <header className="mb-9 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5596ff]">
            Control centre
          </p>
          <h1 className="font-display text-3xl font-bold">Dashboard</h1>
          <p className="mt-2 max-w-2xl text-[#93a4bd]">
            Create short links with aliases, optional expiry and production-grade
            rate limits.
          </p>
        </div>

        <div className="surface flex w-fit items-center gap-3 px-4 py-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#347ff7]/12">
            <Sparkles size={17} className="text-[#5596ff]" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
              API key
            </p>
            <p className="text-sm font-semibold text-[#d9e2f1]">
              {apiKey ? "Active" : "Missing"}
            </p>
          </div>
        </div>
      </header>

      {!apiKey && (
        <section className="mb-6 rounded-2xl border border-amber-400/20 bg-amber-400/8 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle size={20} className="mt-0.5 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-100">API key required</p>
              <p className="mt-1 text-sm leading-relaxed text-amber-100/75">
                Go to the API key page, generate a key, then come back here to
                create short links.
              </p>
              <button
                className="btn-secondary mt-4"
                onClick={() => navigate("/app/settings")}
              >
                Open API key page
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <article key={label} className="surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
                {label}
              </p>
              <Icon size={17} className="text-[#5596ff]" />
            </div>
            <p className="font-display mt-3 text-3xl font-bold">{value}</p>
          </article>
        ))}
      </section>

      <section className="surface mb-6 p-6">
        <div className="mb-6 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#347ff7]/12">
            <Plus size={20} className="text-[#5596ff]" />
          </span>

          <div>
            <h2 className="font-display text-lg font-bold">Create a short link</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#93a4bd]">
              Custom aliases are optional. Expiry is optional. Redirects remain
              public.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4">
          <div>
            <label className="label" htmlFor="longUrl">
              Destination URL
            </label>
            <input
              id="longUrl"
              className="field"
              value={form.longUrl}
              onChange={(event) => updateField("longUrl", event.target.value)}
              placeholder="https://github.com"
              type="url"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="customAlias">
                Custom alias
              </label>
              <input
                id="customAlias"
                className="field"
                value={form.customAlias}
                onChange={(event) =>
                  updateField("customAlias", event.target.value)
                }
                placeholder="my-repo"
                minLength={3}
                maxLength={20}
              />
            </div>

            <div>
              <label className="label" htmlFor="expiresInDays">
                Expiry in days
              </label>
              <input
                id="expiresInDays"
                className="field"
                value={form.expiresInDays}
                onChange={(event) =>
                  updateField("expiresInDays", event.target.value)
                }
                placeholder="30"
                type="number"
                min={1}
                max={3650}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-400/20 bg-red-400/8 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {message && (
            <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/8 px-4 py-3 text-sm text-emerald-300">
              {message}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button className="btn-primary" disabled={loading || !apiKey}>
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}
              {loading ? "Creating" : "Create short link"}
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate("/app/settings")}
            >
              Manage API key
            </button>
          </div>
        </form>
      </section>

      <section className="surface overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-[#1d2940] px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Recent links</h2>
            <p className="mt-1 text-sm text-[#8090aa]">
              Stored locally in this browser for demo convenience.
            </p>
          </div>

          <span className="w-fit rounded-full border border-[#263550] bg-[#101827] px-3 py-1 text-xs font-bold text-[#8090aa]">
            {links.length} saved
          </span>
        </div>

        {links.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Link2 size={28} className="mx-auto text-[#3b4b66]" />
            <p className="mt-4 font-semibold">No links yet</p>
            <p className="mt-1 text-sm text-[#8090aa]">
              Create your first short link above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#1d2940]">
            {links.map((link) => (
              <article
                key={link.shortCode}
                className="flex flex-col gap-4 px-6 py-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={link.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-sm font-bold text-[#5596ff] hover:underline"
                    >
                      /{link.shortCode}
                    </a>

                    {link.expiresAt && (
                      <span className="rounded-full border border-amber-400/20 bg-amber-400/8 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                        expires
                      </span>
                    )}
                  </div>

                  <p className="mt-2 truncate text-sm text-[#93a4bd]">
                    {link.longUrl}
                  </p>

                  <p className="mt-1 text-xs text-[#687a97]">
                    Created {new Date(link.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    className="btn-secondary"
                    onClick={() => copyLink(link)}
                  >
                    {copiedCode === link.shortCode ? (
                      <Check size={15} className="text-emerald-400" />
                    ) : (
                      <Copy size={15} />
                    )}
                    {copiedCode === link.shortCode ? "Copied" : "Copy"}
                  </button>

                  <button
                    className="btn-secondary"
                    onClick={() =>
                      navigate(`/app/analytics?code=${link.shortCode}`)
                    }
                  >
                    <ExternalLink size={15} />
                    Stats
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}