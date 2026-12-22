import { ArrowUpRight } from "lucide-react";

export type Platform = {
  name: string;
  url: string;
  desc: string;
  tag: string;
  tone: string;
};

export const PLATFORMS: Platform[] = [
  {
    name: "Smart India Hackathon",
    url: "https://www.sih.gov.in/",
    desc: "Govt. of India nationwide hackathon for students.",
    tag: "India · Govt",
    tone: "from-orange-50 to-white ring-orange-200/70 text-orange-700",
  },
  {
    name: "Internshala Competitions",
    url: "https://internshala.com/competitions/",
    desc: "Coding, design & case competitions for students.",
    tag: "India · Student",
    tone: "from-sky-50 to-white ring-sky-200/70 text-sky-700",
  },
  {
    name: "MLH Events",
    url: "https://mlh.io/seasons/2026/events",
    desc: "Global student hackathon league every weekend.",
    tag: "Global · Student",
    tone: "from-rose-50 to-white ring-rose-200/70 text-rose-700",
  },
  {
    name: "HackerEarth Challenges",
    url: "https://www.hackerearth.com/challenges/",
    desc: "Hiring hackathons & algorithm contests.",
    tag: "Global · Hiring",
    tone: "from-indigo-50 to-white ring-indigo-200/70 text-indigo-700",
  },
  {
    name: "HackerRank Contests",
    url: "https://www.hackerrank.com/contests",
    desc: "Weekly algorithm, ML & SQL contests.",
    tag: "Global · Rated",
    tone: "from-emerald-50 to-white ring-emerald-200/70 text-emerald-700",
  },
  {
    name: "Kaggle Competitions",
    url: "https://www.kaggle.com/competitions",
    desc: "ML competitions with real datasets and prizes.",
    tag: "ML · Data",
    tone: "from-cyan-50 to-white ring-cyan-200/70 text-cyan-700",
  },
  {
    name: "Codeforces Rounds",
    url: "https://codeforces.com/contests",
    desc: "Weekly rated competitive programming rounds.",
    tag: "Global · Rated",
    tone: "from-blue-50 to-white ring-blue-200/70 text-blue-700",
  },
  {
    name: "AtCoder",
    url: "https://atcoder.jp/contests/",
    desc: "Japan-based algorithm contests, English supported.",
    tag: "Global · Rated",
    tone: "from-slate-100 to-white ring-slate-200/70 text-slate-700",
  },
  {
    name: "TopCoder",
    url: "https://www.topcoder.com/community/competitive-programming",
    desc: "SRMs, marathon matches and design challenges.",
    tag: "Global · Prize",
    tone: "from-amber-50 to-white ring-amber-200/70 text-amber-700",
  },
  {
    name: "CodeChef",
    url: "https://www.codechef.com/contests",
    desc: "Long, Cook-off & Lunchtime rated contests.",
    tag: "Global · Rated",
    tone: "from-amber-50 to-white ring-amber-200/70 text-amber-800",
  },
  {
    name: "LeetCode",
    url: "https://leetcode.com/contest/",
    desc: "Weekly & biweekly algorithm rounds.",
    tag: "Global · Rated",
    tone: "from-yellow-50 to-white ring-yellow-200/70 text-yellow-700",
  },
  {
    name: "Devfolio",
    url: "https://devfolio.co/hackathons",
    desc: "India's hackathon hub — ETH, dev & product tracks.",
    tag: "India · Global",
    tone: "from-fuchsia-50 to-white ring-fuchsia-200/70 text-fuchsia-700",
  },
];

export function PlatformsGrid() {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <h3 className="font-display text-base font-black tracking-tight">
              More platforms
            </h3>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Jump straight to the source
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {PLATFORMS.map((p) => (
          <a
            key={p.name}
            href={p.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`group relative flex flex-col gap-2 rounded-3xl border border-slate-200/70 bg-gradient-to-br p-4 shadow-xs ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${p.tone}`}
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {p.tag}
              </span>
              <ArrowUpRight className="h-4 w-4 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#0b1220]" />
            </div>
            <h4 className="font-display text-sm font-black tracking-tight text-[#0b1220]">
              {p.name}
            </h4>
            <p className="text-[11px] leading-snug text-slate-600">{p.desc}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
