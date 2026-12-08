import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, BarChart3, KeyRound } from "lucide-react";
import { Logo, Stamp } from "./ui";
import { useApiKey } from "../lib/storage";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/app/settings", label: "API key", icon: KeyRound },
];

export default function Layout() {
  const apiKey = useApiKey();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="box-side on-box lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="px-6 pt-6 pb-4">
          <Logo dark />
        </div>

        <nav aria-label="Main" className="flex gap-2 overflow-x-auto px-4 pb-4 lg:flex-1 lg:flex-col lg:overflow-visible lg:pl-4 lg:pr-0">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden px-6 pb-6 lg:block">
          <div className="rounded-[3px] p-4" style={{ background: "rgba(0,0,0,.22)" }}>
            <p className="text-[13px] font-semibold" style={{ color: "rgba(245,240,225,.85)" }}>
              API key
            </p>
            <div className="mt-2">
              {apiKey ? (
                <Stamp tone="green" small style={{ color: "#8fe0ae" }}>Active</Stamp>
              ) : (
                <Stamp tone="red" small style={{ color: "#ff9d92" }}>Missing</Stamp>
              )}
            </div>
          </div>
        </div>
        <div className="flute hidden lg:block" />
      </aside>

      <main className="min-w-0 p-5 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-[1100px]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
