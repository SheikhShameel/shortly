import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Clock,
  ExternalLink,
  Loader2,
  MousePointerClick,
  Search,
  TimerReset,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { fetchAnalytics } from "../lib/api";
import { getApiKey } from "../lib/storage";

function formatDate(value) {
  if (!value) {
    return "Never";
  }

  return new Date(value).toLocaleString();
}

export default function Analytics() {
  const [searchParams] = useSearchParams();

  const [apiKey, setApiKey] = useState(getApiKey());
  const [shortCode, setShortCode] = useState(searchParams.get("code") || "");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  async function loadAnalytics(codeToLoad = shortCode) {
    setError("");
    setSearched(true);

    const latestKey = getApiKey();
    setApiKey(latestKey);

    if (!latestKey) {
      setError("Generate an API key first from the API key page.");
      return;
    }

    if (!codeToLoad.trim()) {
      setError("Enter a short code.");
      return;
    }

    setLoading(true);

    try {
      const data = await fetchAnalytics(codeToLoad.trim(), latestKey);
      setAnalytics(data);
    } catch (requestError) {
      setAnalytics(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const codeFromUrl = searchParams.get("code");

    if (codeFromUrl) {
      setShortCode(codeFromUrl);
      loadAnalytics(codeFromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const metricCards = useMemo(() => {
    if (!analytics) return [];

    return [
      {
        label: "Total clicks",
        value: analytics.totalClicks,
        icon: MousePointerClick,
      },
      {
        label: "Last clicked",
        value: formatDate(analytics.lastClicked),
        icon: Clock,
      },
      {
        label: "Created",
        value: formatDate(analytics.createdAt),
        icon: TimerReset,
      },
    ];
  }, [analytics]);

  return (
    <div>
      <header className="mb-9">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5596ff]">
          Link intelligence
        </p>

        <h1 className="font-display text-3xl font-bold">Analytics</h1>

        <p className="mt-2 max-w-2xl text-[#93a4bd]">
          Clicks are published to Kafka during redirects and aggregated
          asynchronously by the analytics consumer.
        </p>
      </header>

      <section className="surface mb-6 p-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            loadAnalytics();
          }}
          className="grid gap-4 sm:grid-cols-[1fr_auto]"
        >
          <div>
            <label className="label" htmlFor="shortCode">
              Short code
            </label>

            <input
              id="shortCode"
              className="field"
              value={shortCode}
              onChange={(event) => setShortCode(event.target.value)}
              placeholder="front-test"
            />
          </div>

          <div className="flex items-end">
            <button className="btn-primary min-h-11" disabled={loading}>
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Search size={16} />
              )}
              {loading ? "Loading" : "Get analytics"}
            </button>
          </div>
        </form>

        {!apiKey && (
          <div className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/8 px-4 py-3 text-sm text-amber-100">
            Generate an API key first. Analytics requests are protected.
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/8 px-4 py-3 text-sm text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {!analytics && !loading && (
        <section className="surface px-6 py-16 text-center">
          <BarChart3 size={30} className="mx-auto text-[#3b4b66]" />

          <p className="mt-4 font-semibold">
            {searched ? "No analytics loaded" : "Search for a short link"}
          </p>

          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#8090aa]">
            Enter a short code such as front-test. Kafka updates analytics
            asynchronously, so fresh clicks can take a second to appear.
          </p>
        </section>
      )}

      {analytics && (
        <>
          <section className="mb-6 grid gap-4 sm:grid-cols-3">
            {metricCards.map(({ label, value, icon: Icon }) => (
              <article key={label} className="surface p-5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
                    {label}
                  </p>

                  <Icon size={17} className="text-[#5596ff]" />
                </div>

                <p className="font-display mt-3 break-words text-2xl font-bold">
                  {value}
                </p>
              </article>
            ))}
          </section>

          <section className="surface p-6">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold">
                  Link details
                </h2>

                <p className="mt-1 text-sm text-[#8090aa]">
                  Data is read from PostgreSQL after Kafka aggregation.
                </p>
              </div>

              <a
                href={`/backend/${analytics.shortCode}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary"
              >
                <ExternalLink size={15} />
                Open
              </a>
            </div>

            <dl className="grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
                  Short code
                </dt>
                <dd className="mt-2 font-mono text-sm font-bold text-[#5596ff]">
                  /{analytics.shortCode}
                </dd>
              </div>

              <div className="min-w-0">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
                  Original URL
                </dt>
                <dd className="mt-2 break-all text-sm text-[#c1ccdc]">
                  {analytics.longUrl}
                </dd>
              </div>
            </dl>
          </section>
        </>
      )}
    </div>
  );
}