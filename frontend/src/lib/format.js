const nf = new Intl.NumberFormat("en-US");
export const fmtNumber = (n) => nf.format(Math.round(Number(n) || 0));

export function fmtDate(value) {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDateTime(value) {
  if (!value) return "Never";
  return new Date(value).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ago(value) {
  if (!value) return "Never";
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (seconds < 45) return "Just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return fmtDate(value);
}

export function hostOf(url) {
  try {
    const u = new URL(url);
    return u.host + (u.pathname === "/" ? "" : u.pathname);
  } catch {
    return url;
  }
}

/* active | expiring (under 7 days) | expired */
export function linkStatus(link) {
  if (!link.expiresAt) return { key: "active", label: "Active", tone: "green" };
  const msLeft = new Date(link.expiresAt).getTime() - Date.now();
  if (msLeft <= 0) return { key: "expired", label: "Expired", tone: "red" };
  const daysLeft = Math.ceil(msLeft / 86400000);
  if (daysLeft <= 7) return { key: "expiring", label: `${daysLeft}d left`, tone: "amber", daysLeft };
  return { key: "active", label: "Active", tone: "green", daysLeft };
}
