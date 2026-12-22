import { Link } from "@tanstack/react-router";
import {
  ChartNoAxesColumn,
  House,
  Medal,
  Target,
  UserRound,
} from "lucide-react";

export type BottomNavActive = "home" | "insights" | "goals" | "badges" | "profile";

const TABS: {
  id: BottomNavActive;
  to: "/dashboard" | "/insights" | "/goals" | "/badges" | "/profile";
  label: string;
  Icon: typeof House;
}[] = [
  { id: "home", to: "/dashboard", label: "Home", Icon: House },
  { id: "insights", to: "/insights", label: "Insights", Icon: ChartNoAxesColumn },
  { id: "goals", to: "/goals", label: "Goals", Icon: Target },
  { id: "badges", to: "/badges", label: "Badges", Icon: Medal },
  { id: "profile", to: "/profile", label: "Profile", Icon: UserRound },
];

export function BottomNav({ active }: { active: BottomNavActive }) {
  return (
    <nav aria-label="Primary" className="md:hidden">
      {TABS.map(({ id, to, label, Icon }) => {
        const isActive = active === id;
        return (
          <Link
            key={id}
            to={to}
            className={isActive ? "active" : ""}
            aria-current={isActive ? "page" : undefined}
          >
            {isActive && <span data-testid="active-pill" aria-hidden="true" className="sr-only" />}
            <span>
              <Icon size={21} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
