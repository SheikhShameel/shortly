const BASE = import.meta.env.VITE_API_BASE_URL || "/backend";

async function parse(response) {
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!response.ok) {
    const message =
      (data && data.message) ||
      (typeof data === "string" && data) ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function createApiKey(owner) {
  const response = await fetch(
    `${BASE}/api/v1/keys?owner=${encodeURIComponent(owner)}`,
    { method: "POST" }
  );
  const key = await parse(response);
  return typeof key === "string" ? key.trim() : key;
}

export async function createShortUrl(form, apiKey) {
  const response = await fetch(`${BASE}/api/v1/urls`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": apiKey },
    body: JSON.stringify({
      longUrl: form.longUrl.trim(),
      customAlias: form.customAlias?.trim() || null,
      expiresInDays: form.expiresInDays ? Number(form.expiresInDays) : null,
    }),
  });
  return parse(response);
}

export async function fetchAnalytics(shortCode, apiKey) {
  const response = await fetch(
    `${BASE}/api/v1/analytics/${encodeURIComponent(shortCode)}`,
    { headers: { "X-API-Key": apiKey } }
  );
  return parse(response);
}
