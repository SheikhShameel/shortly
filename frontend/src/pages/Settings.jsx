import { useState } from "react";
import { Check, Copy, Eye, EyeOff, KeyRound, Loader2, Trash2 } from "lucide-react";
import { createApiKey } from "../lib/api";
import { removeApiKey, saveApiKey, useApiKey } from "../lib/storage";
import { PageHeader, Panel, Stamp } from "../components/ui";

const SPECS = [
  ["Authentication", "X-API-Key request header"],
  ["Rate limit", "10-request token bucket"],
  ["Refill rate", "10 tokens per minute"],
  ["Coordination", "Atomic Redis Lua script"],
];

export default function Settings() {
  const apiKey = useApiKey();
  const [owner, setOwner] = useState("shameel");
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function generateKey() {
    if (!owner.trim()) return setError("Enter an owner name.");
    setLoading(true);
    setError("");
    setMessage("");
    try {
      saveApiKey(await createApiKey(owner.trim()));
      setVisible(true);
      setMessage("Key generated and saved in this browser.");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function copy(text, id) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      setError("Copy failed. Select the text and copy it manually.");
    }
  }

  function deleteKey() {
    removeApiKey();
    setVisible(false);
    setMessage("Key removed from this browser.");
    setError("");
  }

  const masked = apiKey ? `${apiKey.slice(0, 6)}${"•".repeat(24)}${apiKey.slice(-4)}` : "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const snippet = `curl -X POST ${origin}/backend/api/v1/urls \\
  -H "X-API-Key: ${visible && apiKey ? apiKey : "<your-key>"}" \\
  -H "Content-Type: application/json" \\
  -d '{"longUrl":"https://example.com","customAlias":"demo"}'`;

  return (
    <div>
      <PageHeader title="API key">
        Shortly checks the X-API-Key header on every request that creates links or reads analytics.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="sheet relative p-5 pt-8 sm:p-6 sm:pt-8" aria-labelledby="issue-title">
          <span className="tape" style={{ top: -12, right: 32, transform: "rotate(3deg)" }} />
          <h2 id="issue-title" className="display text-[1.9rem]">Issue a key</h2>
          <p className="mt-1 mb-5 text-[14px] muted">The backend generates a 43-character key with SecureRandom.</p>
          <div className="grid gap-4">
            <div>
              <label className="label" htmlFor="owner">Owner name</label>
              <input id="owner" className="field" value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="shameel" maxLength={100} />
              <p className="hint">Used to label the key in the database</p>
            </div>
            {error && <div className="notice notice-error" role="alert">{error}</div>}
            {message && <div className="notice notice-ok" role="status">{message}</div>}
            <div>
              <button className="btn btn-primary btn-lg" onClick={generateKey} disabled={loading}>
                {loading ? <Loader2 size={17} className="animate-spin" /> : <KeyRound size={17} />}
                {loading ? "Generating" : apiKey ? "Generate a new key" : "Generate key"}
              </button>
            </div>
          </div>
        </section>

        <section className="sheet overflow-hidden" aria-labelledby="active-title">
          <div className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6" style={{ background: "var(--ink)", color: "var(--paper)" }}>
            <h2 id="active-title" className="display text-[1.35rem]">Active key</h2>
            {apiKey ? <Stamp tone="green" small style={{ color: "#8fe0ae" }}>Active</Stamp> : <Stamp tone="red" small style={{ color: "#ff9d92" }}>Missing</Stamp>}
          </div>
          {apiKey ? (
            <div className="p-5 sm:p-6">
              <p className="code m-0 break-all text-[1.02rem] leading-7">{visible ? apiKey : masked}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button className="btn btn-sm" onClick={() => setVisible((v) => !v)}>
                  {visible ? <EyeOff size={14} /> : <Eye size={14} />}{visible ? "Hide" : "Reveal"}
                </button>
                <button className="btn btn-sm" onClick={() => copy(apiKey, "key")}>
                  {copied === "key" ? <Check size={14} /> : <Copy size={14} />}{copied === "key" ? "Copied" : "Copy"}
                </button>
                <button className="btn btn-sm" onClick={deleteKey}><Trash2 size={14} /> Remove from browser</button>
              </div>
              <p className="mt-5 text-[13px] leading-relaxed muted">
                The key lives in this browser's local storage. Removing it here does not deactivate it in the database.
              </p>
            </div>
          ) : (
            <p className="p-6 text-[14.5px] muted">No key saved in this browser. Issue one to start creating links.</p>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Panel title="Limits">
          <dl className="m-0 divide-perf">
            {SPECS.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <dt className="text-[14px] font-semibold muted">{k}</dt>
                <dd className="m-0 text-right text-[14.5px]">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel
          title="Use it from the terminal"
          actions={
            <button className="btn btn-sm" onClick={() => copy(snippet, "snippet")}>
              {copied === "snippet" ? <Check size={14} /> : <Copy size={14} />}{copied === "snippet" ? "Copied" : "Copy"}
            </button>
          }
        >
          <pre className="m-0 overflow-x-auto rounded-[3px] p-4 text-[12.5px] leading-6" style={{ background: "var(--ink)", color: "var(--paper)", fontFamily: "var(--font-code)" }}>
            {snippet}
          </pre>
        </Panel>
      </div>
    </div>
  );
}
