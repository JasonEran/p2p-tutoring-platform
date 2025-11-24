import Link from "next/link";

import HeroSearch from "@/components/hero-search";
import prisma from "@/lib/prisma";

const DEMO_QUERIES = ["MIT 6.006", "NUS CS1010", "Machine Learning"];

const FEATURE_HIGHLIGHTS = [
  {
    title: "Verified Peers",
    body: "We check every transcript so you only learn from A-grade students.",
  },
  {
    title: "AI Matching",
    body: "Vector search over syllabi finds tutors who aced your exact course.",
  },
  {
    title: "Seamless Sessions",
    body: "Booking, payments, and virtual classrooms are baked right in.",
  },
];

export default async function LandingPage() {
  const liveTutors = await prisma.user.findMany({
    where: {
      role: "TUTOR",
      isVerified: true,
    },
    orderBy: [
      {
        reviewsReceived: {
          _count: "desc",
        },
      },
      { createdAt: "desc" },
    ],
    take: 4,
    include: {
      university: true,
      _count: { select: { reviewsReceived: true } },
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-slate-100">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-16 md:py-20">
        <section className="rounded-[40px] border border-white/70 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-10 shadow-[0_45px_120px_rgba(99,102,241,0.25)]">
          <div className="grid gap-12 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-indigo-500">
                On-demand peer learning
              </p>
              <h1 className="mt-4 text-4xl font-semibold leading-tight text-slate-900 md:text-5xl">
                Find a Tutor Who Aced Exactly Your Course.
              </h1>
              <p className="mt-4 text-lg text-slate-600">
                Search by course code, concept, or assignment. We’ll show you classmates who already
                crushed it and can meet this week.
              </p>
              <HeroSearch demoQueries={DEMO_QUERIES} />
            </div>
            <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-inner lg:col-span-2">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Why students switch
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-slate-600">
                <li className="rounded-2xl border border-slate-100 p-4">
                  Professional tutors rarely sat through your lecture. P2P Tutors pairs you with
                  someone who did.
                </li>
                <li className="rounded-2xl border border-slate-100 p-4">
                  AI-powered search matches syllabus descriptions to real peers.
                </li>
                <li className="rounded-2xl border border-slate-100 p-4">
                  Payment, video, and feedback happen inside one secure flow.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/70 bg-white p-8 shadow-xl">
          <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                Live Tutors
              </p>
              <h2 className="text-3xl font-semibold text-slate-900">
                Browse peers ready to teach this week
              </h2>
              <p className="text-slate-500">
                Pulled straight from our verified tutor roster — no staged mocks, just who’s live now.
              </p>
            </div>
            <Link
              href="/search"
              className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              View full marketplace
            </Link>
          </header>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {liveTutors.length === 0 ? (
              <div className="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
                Verified tutors will appear here as soon as they finish onboarding. Try a search to
                see available courses.
              </div>
            ) : (
              liveTutors.map((tutor) => (
                <Link
                  key={tutor.id}
                  href={`/tutors/${tutor.id}`}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-lg font-semibold text-indigo-700">
                      {tutor.name?.split(" ").map((part) => part[0]).join("") ?? "PT"}
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-slate-900">
                        {tutor.name ?? "Tutor"}
                      </p>
                      <p className="text-sm text-slate-500">
                        {tutor.university?.name ?? "University"}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">
                    {tutor.bio?.slice(0, 120) ?? "Verified peer tutor."}
                  </p>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    ⭐ {tutor._count.reviewsReceived} reviews
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-white/70 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Trust & Technology
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-slate-900">
            Built for verified, AI-guided learning
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {FEATURE_HIGHLIGHTS.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5"
              >
                <p className="text-base font-semibold text-slate-900">{feature.title}</p>
                <p className="mt-2 text-sm text-slate-600">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
