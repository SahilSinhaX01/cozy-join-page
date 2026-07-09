import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  Info,
  LinkIcon,
  MapPin,
  Sparkles,
  Ticket,
  Trophy,
  Users,
} from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { EVENTS, getEventById, type EventCategory } from "@/lib/events-data";
import {
  FavoriteToggleButton,
  ReminderPicker,
} from "@/components/EventFavoriteControls";
import { AddToCalendarButton } from "@/components/AddToCalendarButton";

export const Route = createFileRoute("/_authenticated/events/$eventId")({
  loader: ({ params }) => {
    const event = getEventById(params.eventId);
    if (!event) throw notFound();
    return { event };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Event not found — GitFit" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { event } = loaderData;
    return {
      meta: [
        { title: `${event.title} — GitFit Events` },
        { name: "description", content: event.description.slice(0, 155) },
        { property: "og:title", content: `${event.title} — GitFit Events` },
        { property: "og:description", content: event.description.slice(0, 155) },
      ],
    };
  },
  notFoundComponent: EventNotFound,
  component: EventDetailPage,
});

function EventNotFound() {
  return (
    <div className="min-h-dvh bg-slate-50 pb-28 font-body text-[#0b1220]">
      <main className="mx-auto flex min-h-[70vh] w-full max-w-[600px] flex-col items-center justify-center px-5 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 shadow-xs">
          <Info className="h-6 w-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-black tracking-tight">
          Event not found
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          The event you're looking for doesn't exist or was removed.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to all events
        </Link>
      </main>
      <BottomNav active="home" />
    </div>
  );
}

function EventDetailPage() {
  const { event } = Route.useLoaderData();

  const related = EVENTS.filter(
    (e) => e.id !== event.id && e.category === event.category,
  ).slice(0, 3);

  const registrationUrl = event.registrationUrl ?? event.url;

  return (
    <div className="min-h-dvh bg-slate-50 pb-32 font-body text-[#0b1220]">
      <nav className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[900px] items-center justify-between px-5 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/events"
              aria-label="Back to events"
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-slate-700 shadow-xs transition hover:text-[#0b1220]"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                Event detail
              </span>
              <h1 className="font-display text-lg font-black tracking-tight text-[#0b1220]">
                {event.host}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AddToCalendarButton event={event} />
            <FavoriteToggleButton eventId={event.id} />
            <ReminderPicker eventId={event.id} />
            <a
              href={event.url}
              target="_blank"
              rel="noreferrer noopener"
              className="hidden items-center gap-1.5 rounded-2xl border border-slate-200/70 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:text-[#0b1220] sm:inline-flex"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Official page
            </a>
          </div>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[900px] space-y-5 px-5 pt-5">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/60 bg-gradient-to-br from-slate-900 via-slate-900 to-[#0b1220] p-6 text-white shadow-xl shadow-slate-900/20">
          <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:14px_14px]" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  "rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider " +
                  categoryChipClass(event.category)
                }
              >
                {event.category}
              </span>
              {event.featured && (
                <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                  <Sparkles className="h-3 w-3" /> Featured
                </span>
              )}
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                {event.mode}
              </span>
            </div>
            <h2 className="mt-3 font-display text-3xl font-black tracking-tight">
              {event.title}
            </h2>
            <p className="mt-1 text-sm text-slate-300">Hosted by {event.host}</p>

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <HeroStat
                icon={<Calendar className="h-4 w-4" />}
                label="When"
                value={event.starts}
              />
              <HeroStat
                icon={
                  event.mode === "Online" ? (
                    <Globe className="h-4 w-4" />
                  ) : (
                    <MapPin className="h-4 w-4" />
                  )
                }
                label="Where"
                value={event.location}
              />
              <HeroStat
                icon={<Trophy className="h-4 w-4" />}
                label="Prize"
                value={event.prize ?? "Recognition"}
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={registrationUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-lg shadow-black/20 transition hover:-translate-y-0.5"
              >
                <Ticket className="h-4 w-4" /> Register now
                <ExternalLink className="h-3.5 w-3.5 opacity-60" />
              </a>
              <a
                href={event.url}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                <ExternalLink className="h-4 w-4" /> Official page
              </a>
              <AddToCalendarButton event={event} variant="dark" label />
            </div>
          </div>
        </section>

        {/* About */}
        <section className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-xs">
          <SectionTitle
            icon={<Info className="h-4 w-4" />}
            title="About this event"
          />
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            {event.description}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {event.tags.map((t: string) => (
              <span
                key={t}
                className="rounded-full border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-600"
              >
                {t}
              </span>
            ))}
          </div>
        </section>

        {/* Details grid */}
        <section className="grid gap-3 md:grid-cols-2">
          {event.format && (
            <DetailCard
              icon={<Calendar className="h-4 w-4" />}
              label="Format"
              value={event.format}
            />
          )}
          {event.eligibility && (
            <DetailCard
              icon={<Users className="h-4 w-4" />}
              label="Eligibility"
              value={event.eligibility}
            />
          )}
          <DetailCard
            icon={
              event.mode === "Online" ? (
                <Globe className="h-4 w-4" />
              ) : (
                <MapPin className="h-4 w-4" />
              )
            }
            label="Location"
            value={`${event.mode} · ${event.location}`}
          />
          <DetailCard
            icon={<Calendar className="h-4 w-4" />}
            label="Schedule"
            value={event.starts + (event.endsLabel ? ` → ${event.endsLabel}` : "")}
          />
        </section>

        {/* Links */}
        {event.links && event.links.length > 0 && (
          <section className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-xs">
            <SectionTitle
              icon={<LinkIcon className="h-4 w-4" />}
              title="Useful links"
            />
            <ul className="mt-3 divide-y divide-slate-100">
              {event.links!.map((l: { label: string; url: string }) => (
                <li key={l.url}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="group flex items-center justify-between gap-3 py-3 text-sm text-slate-700 hover:text-[#0b1220]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      {l.label}
                    </span>
                    <ExternalLink className="h-4 w-4 text-slate-400 transition group-hover:text-[#0b1220]" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Registration CTA (bottom) */}
        <section className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-white to-indigo-50/60 p-6 shadow-xs">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-black tracking-tight">
                Ready to join {event.title}?
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Registration opens on the official host page. Bookmark it and
                you're set.
              </p>
            </div>
            <a
              href={registrationUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition hover:-translate-y-0.5 hover:bg-[#0b1220]"
            >
              <Ticket className="h-4 w-4" /> Register
              <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            </a>
          </div>
        </section>

        {/* Related */}
        {related.length > 0 && (
          <section className="space-y-3">
            <SectionTitle
              icon={<Sparkles className="h-4 w-4" />}
              title={`More ${event.category.toLowerCase()}s`}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to="/events/$eventId"
                  params={{ eventId: r.id }}
                  className="group flex flex-col gap-2 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    {r.host}
                  </span>
                  <span className="font-display text-sm font-black tracking-tight text-[#0b1220]">
                    {r.title}
                  </span>
                  <span className="text-[11px] text-slate-500">{r.starts}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <BottomNav active="home" />
    </div>
  );
}

function HeroStat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-300">
        <span className="text-slate-400">{icon}</span>
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

function DetailCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-xs">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        <span className="text-slate-500">{icon}</span>
        {label}
      </div>
      <div className="mt-1.5 text-sm font-semibold text-[#0b1220]">{value}</div>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/70 bg-white text-slate-700 shadow-xs">
        {icon}
      </div>
      <h3 className="font-display text-base font-black tracking-tight">{title}</h3>
    </div>
  );
}

function categoryChipClass(c: EventCategory) {
  switch (c) {
    case "Hackathon":
      return "bg-indigo-500/20 text-indigo-200 border border-indigo-400/30";
    case "Contest":
      return "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30";
    case "Conference":
      return "bg-sky-500/20 text-sky-200 border border-sky-400/30";
    case "Bootcamp":
      return "bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/30";
  }
}
