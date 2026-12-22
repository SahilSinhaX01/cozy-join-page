import { SiGithub, SiLeetcode } from "react-icons/si";

export type PlatformId = "leetcode" | "codeforces" | "github";

export const PLATFORM_COLORS: Record<PlatformId, string> = {
  leetcode: "#ffad25",
  codeforces: "#589fff",
  github: "#a887ff",
};

export function PlatformLogo({
  platform,
  size = 23,
}: {
  platform: PlatformId;
  size?: number;
}) {
  if (platform === "leetcode") {
    return <SiLeetcode size={size} color="#ffab18" />;
  }
  if (platform === "github") {
    return <SiGithub size={size} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect y="9" width="6.5" height="13" rx="1.6" fill="#ffc643" />
      <rect x="8.7" y="2" width="6.5" height="20" rx="1.6" fill="#398aff" />
      <rect x="17.4" y="12" width="6.5" height="10" rx="1.6" fill="#ff515a" />
    </svg>
  );
}
