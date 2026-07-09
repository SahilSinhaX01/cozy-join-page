export type EventCategory = "Hackathon" | "Contest" | "Conference" | "Bootcamp";

export type EventLink = { label: string; url: string };

export type CodingEvent = {
  id: string;
  title: string;
  host: string;
  category: EventCategory;
  mode: "Online" | "In-person" | "Hybrid";
  location: string;
  starts: string;
  endsLabel?: string;
  prize?: string;
  url: string; // primary official page
  registrationUrl?: string;
  tags: string[];
  featured?: boolean;
  description: string;
  eligibility?: string;
  format?: string;
  links?: EventLink[];
};

export const EVENTS: CodingEvent[] = [
  {
    id: "lc-weekly",
    title: "LeetCode Weekly Contest",
    host: "LeetCode",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Every Sunday · 08:00 UTC",
    prize: "Global ranking + LeetCoins",
    url: "https://leetcode.com/contest/",
    registrationUrl: "https://leetcode.com/contest/",
    tags: ["Algorithms", "DSA", "Rated"],
    featured: true,
    description:
      "A weekly 90-minute rated contest with 4 algorithmic problems ramping from easy to hard. Solve as many as you can to gain rating and LeetCoins. Every submission counts toward your global rank and unlocks new titles.",
    eligibility: "Free — any LeetCode account (verified email).",
    format: "4 problems · 90 minutes · Rated",
    links: [
      { label: "Contest schedule", url: "https://leetcode.com/contest/" },
      { label: "How rating works", url: "https://leetcode.com/discuss/general-discussion/468851/New-Contest-Rating-Algorithm-(Coming-Soon)" },
    ],
  },
  {
    id: "lc-biweekly",
    title: "LeetCode Biweekly Contest",
    host: "LeetCode",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Alt. Saturdays · 14:30 UTC",
    prize: "Global ranking",
    url: "https://leetcode.com/contest/",
    registrationUrl: "https://leetcode.com/contest/",
    tags: ["Algorithms", "Rated"],
    description:
      "Bi-weekly rated contest for those in Asia-friendly time zones. Same rules and rating impact as Weekly, with a fresh problem set every other Saturday.",
    format: "4 problems · 90 minutes · Rated",
    links: [{ label: "Contest schedule", url: "https://leetcode.com/contest/" }],
  },
  {
    id: "cf-round",
    title: "Codeforces Round",
    host: "Codeforces",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Weekly · check schedule",
    prize: "Rating change",
    url: "https://codeforces.com/contests",
    registrationUrl: "https://codeforces.com/contests",
    tags: ["Competitive", "Rated"],
    featured: true,
    description:
      "The most popular competitive programming series. Rounds run in Div. 1 / 2 / 3 / 4 tiers so beginners and grandmasters both get problems calibrated to their level. Typical duration is 2 hours with 5–8 tasks.",
    eligibility: "Free — Codeforces account, register before the round starts.",
    format: "5–8 problems · 2 hours · Rated by division",
    links: [
      { label: "All contests", url: "https://codeforces.com/contests" },
      { label: "Rating system", url: "https://codeforces.com/blog/entry/77890" },
    ],
  },
  {
    id: "cf-educational",
    title: "Codeforces Educational Round",
    host: "Codeforces",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Monthly",
    url: "https://codeforces.com/contests",
    registrationUrl: "https://codeforces.com/contests",
    tags: ["Learning", "Div.2"],
    description:
      "Educational rounds focus on classical topics (segment trees, DP on trees, string algorithms). Rated for Div. 2, with detailed editorials afterwards — perfect for building fundamentals.",
    format: "6–8 problems · 2 hours · Rated for Div. 2",
    links: [{ label: "Contests page", url: "https://codeforces.com/contests" }],
  },
  {
    id: "atcoder-abc",
    title: "AtCoder Beginner Contest",
    host: "AtCoder",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Every Saturday · 12:00 UTC",
    url: "https://atcoder.jp/contests/",
    registrationUrl: "https://atcoder.jp/contests/",
    tags: ["Algorithms", "Beginner"],
    description:
      "Japan's premier weekly programming contest with clean, well-tested problems and English statements. ABC (Beginner), ARC (Regular) and AGC (Grand) cover the entire skill ladder.",
    format: "7 problems · 100 minutes · Rated",
    links: [{ label: "All contests", url: "https://atcoder.jp/contests/" }],
  },
  {
    id: "gcj",
    title: "Meta Hacker Cup",
    host: "Meta",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Annual · Qualifiers open",
    prize: "$20,000 + finals invite",
    url: "https://www.facebook.com/codingcompetitions/hacker-cup",
    registrationUrl: "https://www.facebook.com/codingcompetitions/hacker-cup",
    tags: ["Competitive", "Finals"],
    featured: true,
    description:
      "Meta's annual algorithmic programming competition. Open to anyone in the world — advance through Qualification, Rounds 1–3 and win a trip to the on-site World Finals with a $20,000 grand prize.",
    eligibility: "18+ · not a Meta employee · country eligibility applies.",
    format: "Downloadable I/O · multiple rounds · Finals on-site",
    links: [
      { label: "Official page", url: "https://www.facebook.com/codingcompetitions/hacker-cup" },
    ],
  },
  {
    id: "mlh-season",
    title: "MLH Hackathon Season",
    host: "Major League Hacking",
    category: "Hackathon",
    mode: "Hybrid",
    location: "Worldwide",
    starts: "Rolling · every weekend",
    prize: "Varies · swag & cash",
    url: "https://mlh.io/seasons/2026/events",
    registrationUrl: "https://mlh.io/seasons/2026/events",
    tags: ["Students", "48h", "Global"],
    featured: true,
    description:
      "The official student hackathon league. Hundreds of member events every year across North America, Europe, Asia and Africa — mostly free, most under 48 hours, with sponsor prizes, workshops and mentors on-site.",
    eligibility: "Students (high school & university) mainly; some open events.",
    format: "24–48h build sprint · teams up to 4",
    links: [
      { label: "This season's events", url: "https://mlh.io/seasons/2026/events" },
      { label: "Code of conduct", url: "https://mlh.io/code-of-conduct" },
    ],
  },
  {
    id: "devpost-featured",
    title: "Devpost Featured Hackathons",
    host: "Devpost",
    category: "Hackathon",
    mode: "Online",
    location: "Global",
    starts: "Rolling",
    prize: "Cash + API credits",
    url: "https://devpost.com/hackathons",
    registrationUrl: "https://devpost.com/hackathons",
    tags: ["Web", "AI", "Open"],
    description:
      "The largest listing of online hackathons — from AWS and Google to indie community events. Filter by prize, theme (AI, Web3, sustainability) and eligibility. Submit a project video + repo to be judged.",
    format: "Days to weeks · asynchronous · online submission",
    links: [{ label: "Browse hackathons", url: "https://devpost.com/hackathons" }],
  },
  {
    id: "kaggle",
    title: "Kaggle Competitions",
    host: "Kaggle",
    category: "Contest",
    mode: "Online",
    location: "Global",
    starts: "Rolling",
    prize: "Up to $100,000",
    url: "https://www.kaggle.com/competitions",
    registrationUrl: "https://www.kaggle.com/competitions",
    tags: ["ML", "Data Science"],
    description:
      "Machine-learning competitions hosted by companies and research labs. Datasets, notebooks and a public leaderboard included. Featured competitions award medals that count toward Kaggle tier progression.",
    format: "Weeks to months · CSV / notebook submissions · leaderboard",
    links: [{ label: "All competitions", url: "https://www.kaggle.com/competitions" }],
  },
  {
    id: "hackthenorth",
    title: "Hack the North",
    host: "University of Waterloo",
    category: "Hackathon",
    mode: "In-person",
    location: "Waterloo, Canada",
    starts: "September (annual)",
    prize: "$50k+ prize pool",
    url: "https://hackthenorth.com/",
    registrationUrl: "https://hackthenorth.com/",
    tags: ["Flagship", "Student"],
    description:
      "Canada's biggest hackathon — 1,000+ students fly in for a 36-hour build weekend with top sponsors, mentors and speakers. Travel reimbursements available for admitted hackers.",
    eligibility: "University / recent grad students worldwide.",
    format: "36 hours in-person · teams of up to 4",
    links: [{ label: "Apply", url: "https://hackthenorth.com/" }],
  },
  {
    id: "pennapps",
    title: "PennApps",
    host: "University of Pennsylvania",
    category: "Hackathon",
    mode: "In-person",
    location: "Philadelphia, USA",
    starts: "Fall (annual)",
    url: "https://pennapps.com/",
    registrationUrl: "https://pennapps.com/",
    tags: ["Oldest collegiate"],
    description:
      "The world's original college hackathon, running since 2009. 36 hours of hacking with an emphasis on ambitious hardware + software projects. Category prizes span AR, health, fintech and more.",
    format: "36 hours · hardware + software encouraged",
    links: [{ label: "Website", url: "https://pennapps.com/" }],
  },
  {
    id: "hackmit",
    title: "HackMIT",
    host: "MIT",
    category: "Hackathon",
    mode: "In-person",
    location: "Cambridge, USA",
    starts: "September (annual)",
    url: "https://hackmit.org/",
    registrationUrl: "https://hackmit.org/",
    tags: ["Elite", "Student"],
    description:
      "MIT's annual undergraduate hackathon. Application-based via a puzzle. 1,000 hackers, unlimited swag, big-name sponsors and one of the most competitive prize tracks in the collegiate circuit.",
    eligibility: "Undergraduate students · puzzle application.",
    format: "24 hours in-person · teams of up to 4",
    links: [{ label: "Apply", url: "https://hackmit.org/" }],
  },
  {
    id: "smart-india",
    title: "Smart India Hackathon",
    host: "Govt. of India",
    category: "Hackathon",
    mode: "Hybrid",
    location: "India",
    starts: "Winter edition · annual",
    prize: "₹1L per team",
    url: "https://www.sih.gov.in/",
    registrationUrl: "https://www.sih.gov.in/",
    tags: ["Nationwide", "Govt"],
    description:
      "A nationwide initiative to help Indian students solve real problems posed by government ministries and industry. Teams pick a problem statement, build a working prototype and pitch it at the grand finale.",
    eligibility: "Teams from AICTE-approved Indian institutions.",
    format: "36-hour grand finale · software & hardware tracks",
    links: [{ label: "Portal", url: "https://www.sih.gov.in/" }],
  },
  {
    id: "google-summer",
    title: "Google Summer of Code",
    host: "Google",
    category: "Bootcamp",
    mode: "Online",
    location: "Global",
    starts: "Applications open Feb",
    prize: "$1,500 – $6,600 stipend",
    url: "https://summerofcode.withgoogle.com/",
    registrationUrl: "https://summerofcode.withgoogle.com/",
    tags: ["OSS", "Mentorship"],
    featured: true,
    description:
      "A 12-week paid mentorship where new contributors work with an open-source organization on a real project. Google pays the stipend — no employer relationship. Great launchpad into serious OSS.",
    eligibility: "18+ · new to the participating OSS org.",
    format: "12 weeks · remote · mentored contribution",
    links: [
      { label: "Program page", url: "https://summerofcode.withgoogle.com/" },
      { label: "Contributor guide", url: "https://google.github.io/gsocguides/student/" },
    ],
  },
  {
    id: "hacktoberfest",
    title: "Hacktoberfest",
    host: "DigitalOcean",
    category: "Bootcamp",
    mode: "Online",
    location: "Global",
    starts: "October · every year",
    prize: "Swag + tree planted",
    url: "https://hacktoberfest.com/",
    registrationUrl: "https://hacktoberfest.com/",
    tags: ["OSS", "Beginner-friendly"],
    description:
      "Global month-long celebration of open source: complete 4 quality pull requests to participating repositories in October and earn digital rewards + a tree planted in your name.",
    eligibility: "Anyone with a GitHub / GitLab account.",
    format: "1 month · 4 merged PRs · async",
    links: [{ label: "Register", url: "https://hacktoberfest.com/" }],
  },
  {
    id: "github-universe",
    title: "GitHub Universe",
    host: "GitHub",
    category: "Conference",
    mode: "Hybrid",
    location: "San Francisco",
    starts: "October (annual)",
    url: "https://githubuniverse.com/",
    registrationUrl: "https://githubuniverse.com/",
    tags: ["DevTools", "AI"],
    description:
      "GitHub's flagship developer conference. Two days of keynotes, workshops and product announcements — Copilot, Actions, security and open-source ecosystem updates. Free virtual pass available.",
    format: "2 days · in-person + free virtual",
    links: [{ label: "Register", url: "https://githubuniverse.com/" }],
  },
  {
    id: "kubecon",
    title: "KubeCon + CloudNativeCon",
    host: "CNCF",
    category: "Conference",
    mode: "Hybrid",
    location: "Rotating cities",
    starts: "Multiple editions / year",
    url: "https://www.cncf.io/kubecon-cloudnativecon-events/",
    registrationUrl: "https://www.cncf.io/kubecon-cloudnativecon-events/",
    tags: ["Cloud", "K8s"],
    description:
      "The cloud-native community's largest gathering. Editions run in North America, Europe, China, Japan and India with 400+ sessions across Kubernetes, service mesh, observability and platform engineering.",
    format: "4 days · workshops + keynotes + hallway track",
    links: [
      { label: "Upcoming editions", url: "https://www.cncf.io/kubecon-cloudnativecon-events/" },
    ],
  },
  {
    id: "wwdc",
    title: "Apple WWDC",
    host: "Apple",
    category: "Conference",
    mode: "Hybrid",
    location: "Cupertino, USA",
    starts: "June (annual)",
    url: "https://developer.apple.com/wwdc/",
    registrationUrl: "https://developer.apple.com/wwdc/",
    tags: ["iOS", "Swift"],
    description:
      "Apple's Worldwide Developers Conference — new OS previews, Swift language updates, hundreds of technical sessions and 1:1 developer labs. Free online for all Apple Developer Program members.",
    eligibility: "Free online · in-person by lottery.",
    format: "1 week · keynote + sessions + labs",
    links: [{ label: "Developer site", url: "https://developer.apple.com/wwdc/" }],
  },
];

export function getEventById(id: string): CodingEvent | undefined {
  return EVENTS.find((e) => e.id === id);
}
