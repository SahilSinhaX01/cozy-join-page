import { Link, useLocation } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  ChartNoAxesColumn,
  CodeXml,
  House,
  Medal,
  Target,
  UserRound,
} from "lucide-react";

type AppHeaderProps = {
  avatarUrl?: string;
  displayName?: string;
  unreadCount?: number;
  onOpenNotifications?: () => void;
};

const NAV_ITEMS = [
  { to: "/dashboard" as const, label: "Home", Icon: House },
  { to: "/insights" as const, label: "Insights", Icon: ChartNoAxesColumn },
  { to: "/goals" as const, label: "Goals", Icon: Target },
  { to: "/badges" as const, label: "Badges", Icon: Medal },
  { to: "/profile" as const, label: "Profile", Icon: UserRound },
];

export function AppHeader({
  avatarUrl,
  displayName = "Dev",
  unreadCount = 0,
  onOpenNotifications,
}: AppHeaderProps) {
  const { pathname } = useLocation();
  const isEvents = pathname.startsWith("/events");

  return (
    <header>
      <div className="wrap between">
        <Link to="/dashboard" className="brand">
          <span>
            <CodeXml strokeWidth={2.6} size={24} />
          </span>
          GitFit
        </Link>

        <nav aria-label="Desktop Navigation">
          {NAV_ITEMS.map(({ to, label, Icon }) => {
            const active = pathname === to || (to === "/dashboard" && pathname === "/");
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={active ? "active" : ""}
              >
                <span>
                  <Icon size={21} />
                </span>
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-5">
          <button
            type="button"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
            className="relative mail-bell"
            onClick={onOpenNotifications}
          >
            <Bell size={21} />
            {unreadCount > 0 && <span>{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>

          <Link
            to="/events"
            aria-label="Events"
            aria-current={isEvents ? "page" : undefined}
          >
            <CalendarDays size={20} />
          </Link>

          <Link to="/profile" aria-label="My profile" className="avatar">
            <img
              src={avatarUrl || "/avatar.webp"}
              alt={displayName}
              className="h-[37px] w-[37px] rounded-full object-cover"
            />
          </Link>
        </div>
      </div>
    </header>
  );
}
