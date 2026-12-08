import { NavLink, Outlet, Link } from "react-router-dom";
import { LayoutDashboard, BarChart3, KeyRound, Link2 } from "lucide-react";

const nav = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/app/settings", label: "API key", icon: KeyRound },
];

export default function Layout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="border-b border-[#1d2940] bg-[#0b1220]/80 lg:min-h-screen lg:border-b-0 lg:border-r">
        <div className="px-6 py-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#347ff7]">
              <Link2 size={18} />
            </span>
            <span className="font-display text-lg font-bold">Shortly</span>
          </Link>
        </div>
        <nav className="flex gap-2 overflow-x-auto px-4 pb-5 lg:block">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors lg:mb-1 ${
                  isActive ? "bg-[#347ff7]/12 text-[#5596ff]" : "text-[#8090aa] hover:bg-[#101827] hover:text-white"
                }`
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden px-6 lg:block">
          <div className="surface p-4">
            <p className="text-xs leading-relaxed text-[#8090aa]">
              Java 21 · Spring Boot · PostgreSQL · Redis · Kafka · Nginx
            </p>
          </div>
        </div>
      </aside>
      <main className="max-w-6xl p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}
