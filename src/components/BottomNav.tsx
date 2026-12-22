import { Link } from "@tanstack/react-router";
import {
  BarChart3,
  Home as HomeIcon,
  Medal,
  Target,
  User,
} from "lucide-react";

export type BottomNavActive = "home" | "insights" | "goals" | "badges" | "profile";

export function BottomNav({ active }: { active: BottomNavActive }) {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-xl"
    >
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-around px-2 py-2">
        <BottomTab
          to="/dashboard"
          icon={<HomeIcon className="h-5 w-5" />}
          label="Home"
          active={active === "home"}
        />
        <BottomTab
          to="/insights"
          icon={<BarChart3 className="h-5 w-5" />}
          label="Insights"
          active={active === "insights"}
        />
        <BottomTab
          to="/goals"
          icon={<Target className="h-5 w-5" />}
          label="Goals"
          active={active === "goals"}
        />
        <BottomTab
          to="/badges"
          icon={<Medal className="h-5 w-5" />}
          label="Badges"
          active={active === "badges"}
        />
        <BottomTab
          to="/profile"
          icon={<User className="h-5 w-5" />}
          label="Profile"
          active={active === "profile"}
        />
      </div>
    </nav>
  );
}

function BottomTab({
  to,
  icon,
  label,
  active,
}: {
  to?: "/dashboard" | "/insights" | "/goals" | "/badges" | "/profile";
  icon: React.ReactNode;
  label: string;
  active?: boolean;
}) {
  const inner = (
    <>
      {active && (
        <span
          data-testid="active-pill"
          aria-hidden
          className="absolute -top-0.5 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-indigo-600"
        />
      )}
      <div
        className={
          active
            ? "flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-[0_6px_16px_-6px_rgba(15,23,42,0.5)] ring-4 ring-indigo-600/10"
            : "flex h-9 w-9 items-center justify-center"
        }
      >
        {icon}
      </div>
      <span
        className={`text-[10px] font-semibold uppercase tracking-wider ${
          active ? "text-[#0b1220]" : ""
        }`}
      >
        {label}
      </span>
    </>
  );
  const cls = `relative flex flex-1 flex-col items-center gap-1 rounded-2xl px-2 py-1.5 transition ${
    active ? "text-[#0b1220]" : "text-slate-500 hover:text-slate-600"
  }`;
  if (to) {
    return (
      <Link to={to} className={cls} aria-current={active ? "page" : undefined}>
        {inner}
      </Link>
    );
  }
  return (
    <button className={cls} aria-current={active ? "page" : undefined}>
      {inner}
    </button>
  );
}
