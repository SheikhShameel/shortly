import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { createApiKey } from "../lib/api";
import { getApiKey, removeApiKey, saveApiKey } from "../lib/storage";

export default function Settings() {
  const [owner, setOwner] = useState("shameel");
  const [apiKey, setApiKey] = useState(getApiKey());
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function generateKey() {
    if (!owner.trim()) {
      setError("Enter an owner name.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const key = await createApiKey(owner.trim());
      saveApiKey(key);
      setApiKey(key);
      setVisible(true);
      setMessage("API key generated and saved in this browser.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function copyKey() {
    await navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function deleteKey() {
    removeApiKey();
    setApiKey("");
    setVisible(false);
    setMessage("API key removed from this browser.");
    setError("");
  }

  const maskedKey = apiKey
    ? `${apiKey.slice(0, 7)}${"•".repeat(24)}${apiKey.slice(-5)}`
    : "";

  return (
    <div>
      <header className="mb-9">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#5596ff]">
          Access control
        </p>

        <h1 className="font-display text-3xl font-bold">API key</h1>

        <p className="mt-2 max-w-2xl text-[#93a4bd]">
          Shortly authenticates write and analytics requests using the
          X-API-Key header.
        </p>
      </header>

      <section className="surface mb-6 p-6">
        <div className="mb-6 flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#347ff7]/12">
            <KeyRound size={20} className="text-[#5596ff]" />
          </span>

          <div>
            <h2 className="font-display text-lg font-bold">
              Generate an API key
            </h2>

            <p className="mt-1 text-sm leading-relaxed text-[#93a4bd]">
              The backend generates a 43-character key using SecureRandom.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="owner">
              Owner name
            </label>

            <input
              id="owner"
              className="field"
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              placeholder="shameel"
              maxLength={100}
            />
          </div>

          <button
            className="btn-primary min-h-11"
            onClick={generateKey}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <KeyRound size={16} />
            )}
            {loading ? "Generating" : "Generate key"}
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-400/20 bg-red-400/8 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-400/8 px-4 py-3 text-sm text-emerald-300">
            {message}
          </div>
        )}
      </section>

      {apiKey ? (
        <section className="surface mb-6 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="label">Active key</p>

              <p className="max-w-2xl break-all font-mono text-sm leading-7 text-[#d9e2f1]">
                {visible ? apiKey : maskedKey}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/8 px-3 py-1.5 text-xs font-bold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Active
            </span>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              className="btn-secondary"
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={15} /> : <Eye size={15} />}
              {visible ? "Hide" : "Reveal"}
            </button>

            <button className="btn-secondary" onClick={copyKey}>
              {copied ? (
                <Check size={15} className="text-emerald-400" />
              ) : (
                <Copy size={15} />
              )}
              {copied ? "Copied" : "Copy"}
            </button>

            <button className="btn-secondary" onClick={deleteKey}>
              <Trash2 size={15} />
              Remove from browser
            </button>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#687a97]">
            The key is stored in this browser’s local storage. Removing it here
            does not deactivate the database record.
          </p>
        </section>
      ) : (
        <section className="surface mb-6 px-6 py-12 text-center">
          <KeyRound size={26} className="mx-auto text-[#3b4b66]" />

          <p className="mt-4 font-semibold">No active API key</p>

          <p className="mt-1 text-sm text-[#8090aa]">
            Generate one above before creating short links.
          </p>
        </section>
      )}

      <section className="surface p-6">
        <div className="mb-5 flex items-center gap-3">
          <ShieldCheck size={19} className="text-[#5596ff]" />

          <h2 className="font-display text-lg font-bold">
            Security and limits
          </h2>
        </div>

        <dl className="grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
              Authentication
            </dt>
            <dd className="mt-2 text-sm text-[#c1ccdc]">
              X-API-Key request header
            </dd>
          </div>

          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
              Rate limit
            </dt>
            <dd className="mt-2 text-sm text-[#c1ccdc]">
              10-request token bucket
            </dd>
          </div>

          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
              Refill rate
            </dt>
            <dd className="mt-2 text-sm text-[#c1ccdc]">
              10 tokens per minute
            </dd>
          </div>

          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#687a97]">
              Coordination
            </dt>
            <dd className="mt-2 text-sm text-[#c1ccdc]">
              Atomic Redis Lua script
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}