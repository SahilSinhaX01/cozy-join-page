export const categories = [
  "Hackathons",
  "Contests",
  "Conferences",
  "Workshops",
  "Bootcamps",
] as const;
type Category = (typeof categories)[number];
export type Listing = {
  id: string;
  title: string;
  host: string;
  category: Category;
  mode: string;
  format: string;
  level: string;
  when: string;
  about: string;
  eligibility: string;
  url: string;
  start?: number;
  duration?: number;
};
function series(
  id: string,
  title: string,
  host: string,
  category: Category,
  mode: string,
  format: string,
  level: string,
  when: string,
  about: string,
  eligibility: string,
  url: string,
): Listing {
  return { id, title, host, category, mode, format, level, when, about, eligibility, url };
}
export const catalog = [
  series(
    "ai",
    "Build with AI",
    "Devpost",
    "Hackathons",
    "Online",
    "Teams",
    "All levels",
    "Browse challenges",
    "Find AI hackathons, prototype an idea and submit a working demo.",
    "Check each challenge for country, age, team size and eligible technology rules.",
    "https://devpost.com/hackathons?search=AI",
  ),
  series(
    "weekly",
    "Weekly Contest",
    "LeetCode",
    "Contests",
    "Online",
    "Solo",
    "All levels",
    "Weekly · 90 min",
    "Practice timed algorithms and data structures across four problems.",
    "Create a LeetCode account and register for the next listed round. Check your local start time.",
    "https://leetcode.com/contest/",
  ),
  series(
    "universe",
    "GitHub Universe",
    "GitHub",
    "Conferences",
    "Hybrid",
    "Solo",
    "All levels",
    "Annual conference",
    "Explore developer tools, AI, security and open source sessions.",
    "Choose an online or venue pass if offered. Check availability and ticket prices with the host.",
    "https://githubuniverse.com/",
  ),
  series(
    "india",
    "Hackathons in India",
    "Unstop",
    "Hackathons",
    "Multiple",
    "Teams",
    "All levels",
    "Explore listings",
    "Browse student and professional hackathons, from campus events to company challenges across India.",
    "Look for your graduation year, course and location in each listing. Check team size before inviting friends.",
    "https://unstop.com/hackathons",
  ),
  series(
    "chef",
    "Starters",
    "CodeChef",
    "Contests",
    "Online",
    "Solo",
    "Beginner",
    "Weekly series",
    "Develop your competitive programming skills with division-based contests.",
    "Sign in to CodeChef and check the division assigned to your rating.",
    "https://www.codechef.com/contests",
  ),
  series(
    "mlh",
    "Global Hack Week",
    "MLH",
    "Workshops",
    "Online",
    "Solo",
    "Beginner",
    "Recurring series",
    "Follow hands-on live workshops and try daily coding challenges with a worldwide community.",
    "Choose a week and register on the official site. Check the schedule for setup instructions.",
    "https://ghw.mlh.io/",
  ),
  series(
    "dev",
    "Devfolio hackathons",
    "Devfolio",
    "Hackathons",
    "Multiple",
    "Teams",
    "All levels",
    "Explore listings",
    "Discover developer hackathons in India and online. Find a theme and build a project with teammates.",
    "Review each event’s application window, attendance requirements and team rules.",
    "https://devfolio.co/hackathons",
  ),
  series(
    "cf",
    "Codeforces rounds",
    "Codeforces",
    "Contests",
    "Online",
    "Solo",
    "Intermediate",
    "Contest calendar",
    "Browse upcoming rounds and practice past problems in virtual contests.",
    "Check division and rating restrictions before registering on Codeforces.",
    "https://codeforces.com/contests",
  ),
  series(
    "fest",
    "DevFest",
    "Google",
    "Conferences",
    "In person",
    "Solo",
    "All levels",
    "Local chapters",
    "Meet nearby Google Developer Groups and explore talks on mobile, cloud and AI.",
    "Find your city, including local chapters in India, then check tickets and RSVP details.",
    "https://developers.google.com/community/devfest",
  ),
  series(
    "camp",
    "Web development curriculum",
    "freeCodeCamp",
    "Bootcamps",
    "Online",
    "Solo",
    "Beginner",
    "Self-paced",
    "Follow a structured series of interactive web development lessons and certification projects.",
    "Start online with a browser and a free account. This is self-paced rather than a live cohort.",
    "https://www.freecodecamp.org/learn/",
  ),
  series(
    "space",
    "Space Apps Challenge",
    "NASA",
    "Hackathons",
    "Hybrid",
    "Teams",
    "All levels",
    "Annual challenge",
    "Use open space and Earth data to solve real-world challenges with a team.",
    "Check the current edition’s local or virtual participation options and age requirements.",
    "https://www.spaceappschallenge.org/",
  ),
  series(
    "kaggle",
    "Data science competitions",
    "Kaggle",
    "Contests",
    "Online",
    "Multiple",
    "Intermediate",
    "Browse competitions",
    "Train models on real datasets and compare predictions on public leaderboards.",
    "Read the specific competition rules for teams, datasets and prize eligibility.",
    "https://www.kaggle.com/competitions",
  ),
  series(
    "python",
    "PyCon India",
    "Python community",
    "Conferences",
    "In person",
    "Solo",
    "All levels",
    "Annual conference",
    "Discover Python talks, community meetups and hands-on sessions in India.",
    "Check the current edition for venue, tickets and separate workshop registration.",
    "https://in.pycon.org/",
  ),
  series(
    "skills",
    "GitHub Skills",
    "GitHub",
    "Workshops",
    "Online",
    "Solo",
    "Beginner",
    "Self-paced",
    "Learn branching, pull requests and automation by working through interactive repositories.",
    "Sign in to GitHub, select a course and follow its repository setup instructions.",
    "https://skills.github.com/",
  ),
  series(
    "boot",
    "Web development bootcamp",
    "The Odin Project",
    "Bootcamps",
    "Online",
    "Solo",
    "Beginner",
    "Self-paced",
    "Build a full-stack portfolio with a free, project-based learning path.",
    "Start with Foundations. A computer and a local development environment are recommended.",
    "https://www.theodinproject.com/paths",
  ),
];
export function schedule(data: unknown, now: number): Listing[] {
  if (!data || typeof data !== "object" || !("result" in data) || !Array.isArray(data.result))
    throw new Error("No schedule");
  const rounds: Listing[] = [];
  for (const r of data.result) {
    if (
      !r ||
      !Number.isSafeInteger(r.id) ||
      typeof r.name !== "string" ||
      !Number.isFinite(r.startTimeSeconds) ||
      !Number.isFinite(r.durationSeconds) ||
      r.durationSeconds <= 0
    )
      continue;
    const start = r.startTimeSeconds * 1000,
      duration = r.durationSeconds * 1000;
    if (start + duration <= now || !["BEFORE", "CODING"].includes(r.phase)) continue;
    rounds.push({
      ...catalog.find((e) => e.id === "cf")!,
      id: `cf-${r.id}`,
      title: r.name,
      start,
      duration,
      level: /Div\. [34]/i.test(r.name) ? "Beginner" : "Intermediate",
      when: new Date(start).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
        timeZoneName: "short",
      }),
      about: `${Math.round(duration / 60000)} minutes of timed competitive programming. Check the official round for problems and registration.`,
      url: `https://codeforces.com/contest/${r.id}`,
    });
  }
  return rounds.sort((a, b) => a.start! - b.start!).slice(0, 10);
}
export function calendarFile(item: Listing) {
  const date = (ms: number) =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d+Z/, "Z");
  const summary = item.title
    .replace(/\\/g, "\\\\")
    .replace(/[\n\r]+/g, " ")
    .replace(/[,;]/g, "\\$&");
  return (
    "data:text/calendar;charset=utf-8," +
    encodeURIComponent(
      [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//GitFit//Events//EN",
        "BEGIN:VEVENT",
        `UID:${item.id}@gitfit`,
        `DTSTAMP:${date(Date.now())}`,
        `DTSTART:${date(item.start!)}`,
        `DTEND:${date(item.start! + item.duration!)}`,
        `SUMMARY:${summary}`,
        `URL:${item.url}`,
        "END:VEVENT",
        "END:VCALENDAR",
        "",
      ].join("\r\n"),
    )
  );
}
