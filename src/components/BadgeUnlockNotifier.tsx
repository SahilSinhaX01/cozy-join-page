import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Trophy } from "lucide-react";
import { getHeatmap, getPlatformStats } from "@/lib/coding-sync.functions";
import type { HeatmapDay, PlatformStat } from "@/lib/coder-metrics";
import {
  computeBadgeDefs,
  unlockedBadgeNames,
} from "@/lib/badges";
import {
  recordBadgeEarned,
  recordSnapshotDiff,
} from "@/lib/badge-timeline";

const STORAGE_PREFIX = "gitfit:badges:unlocked:";

type Props = { userId: string };

/**
 * Watches synced stats/heatmap for this user and toasts once for each
 * newly-unlocked badge. Baseline is stored per user in localStorage so
 * the first render never spams — only *new* unlocks after a sync/retry
 * trigger a notification.
 */
export function BadgeUnlockNotifier({ userId }: Props) {
  const statsFn = useServerFn(getPlatformStats);
  const heatmapFn = useServerFn(getHeatmap);

  const statsQuery = useQuery({
    queryKey: ["coder", "stats", userId],
    queryFn: () => statsFn() as Promise<PlatformStat[]>,
  });
  const heatmapQuery = useQuery({
    queryKey: ["coder", "heatmap", userId],
    queryFn: () => heatmapFn() as Promise<HeatmapDay[]>,
  });

  const baselineLoaded = useRef(false);

  useEffect(() => {
    if (statsQuery.isLoading || heatmapQuery.isLoading) return;
    if (!statsQuery.data && !heatmapQuery.data) return;

    const key = `${STORAGE_PREFIX}${userId}`;
    const stats = statsQuery.data ?? [];
    const heatmap = heatmapQuery.data ?? [];
    const defs = computeBadgeDefs(stats, heatmap);
    const current = unlockedBadgeNames(defs);

    let previous: string[] = [];
    try {
      const raw = localStorage.getItem(key);
      if (raw) previous = JSON.parse(raw) as string[];
    } catch {
      previous = [];
    }
    const hadBaseline = localStorage.getItem(key) !== null;

    // Always keep the stat-diff timeline warm. First call seeds silently.
    recordSnapshotDiff(userId, stats, heatmap);

    if (!hadBaseline || !baselineLoaded.current) {
      if (!hadBaseline) {
        try {
          localStorage.setItem(key, JSON.stringify(current));
        } catch {
          // ignore quota
        }
        baselineLoaded.current = true;
        return;
      }
      baselineLoaded.current = true;
    }

    const prevSet = new Set(previous);
    const newlyUnlocked = current.filter((n) => !prevSet.has(n));
    if (newlyUnlocked.length === 0) return;

    recordBadgeEarned(userId, newlyUnlocked);

    for (const name of newlyUnlocked) {
      toast.success(`Badge unlocked: ${name}`, {
        id: `badge-unlock-${name}`,
        description: "Nice work — a new trophy just landed.",
        icon: <Trophy className="h-4 w-4" />,
        duration: 6000,
      });
    }

    try {
      localStorage.setItem(key, JSON.stringify(current));
    } catch {
      // ignore quota
    }
  }, [
    userId,
    statsQuery.data,
    heatmapQuery.data,
    statsQuery.isLoading,
    heatmapQuery.isLoading,
  ]);

  return null;
}
