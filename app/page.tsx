import Link from "next/link";

import HeroSearch from "@/components/hero-search";
import WaitlistForm from "@/components/waitlist-form";
import prisma from "@/lib/prisma";

const DEMO_QUERIES = ["Linear Algebra", "MIT 6.006", "Python"];

export default async function LandingPage() {
  const featuredTutors = await prisma.user.findMany({
    where: { role: "TUTOR", isVerified: true },
    orderBy: [
      { reviewsReceived: { _count: "desc" } },
      { createdAt: "desc" },
    ],
    take: 3,
    include: {
      university: true,
      _count: { select: { reviewsReceived: true } },
    },
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="sticky top-0 z-30 border-b border-white/20 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4 text-white">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            P2P Tutors
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-slate-200">
            <Link
              href="/search"
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40"
            >
              Browse Tutors
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40"
            >
              Sign In
            </Link>
            <a
              href="#waitlist-form"
              className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
            >
              Get Early Access
            </a>
          </nav>
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-16 md:py-20">
        <section className="rounded-[40px] border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-10 shadow-[0_50px_120px_rgba(15,23,42,0.6)]">
          <div className="grid gap-12 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.4em] text-indigo-400">
                Live product demo
              </p>
              <h1 className="mt-4 text-4xl font-semibold leading-tight text-white md:text-5xl">
                Master Your Grades with Verified Peer Tutors.
              </h1>
              <p className="mt-4 text-lg text-slate-300">
                Try the AI search that matches you with classmates who already aced your exact course.
              </p>
              <HeroSearch demoQueries={DEMO_QUERIES} />
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-inner">
              <WaitlistForm variant="card" />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-lg">
          <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                Featured Tutors
              </p>
              <h2 className="text-3xl font-semibold text-white">Real peers you can book soon</h2>
              <p className="text-sm text-white/70">
                These profiles come directly from our verified tutor roster — no staged screenshots.
              </p>
            </div>
            <Link
              href="/search"
              className="rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-white transition hover:border-white/50"
            >
              Browse marketplace
            </Link>
          </header>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {featuredTutors.length === 0 ? (
              <div className="col-span-3 rounded-2xl border border-dashed border-white/20 bg-white/5 p-8 text-center text-white/70">
                Verified tutors will appear here soon. Search above to see live data.
              </div>
            ) : (
              featuredTutors.map((tutor) => (
                <Link
                  key={tutor.id}
                  href={`/tutors/${tutor.id}`}
                  className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:-translate-y-1 hover:border-white/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-lg font-semibold text-white">
                      {tutor.name?.split(" ").map((part) => part[0]).join("") ?? "PT"}
                    </div>
                    <div>
                      <p className="text-lg font-semibold text-white">{tutor.name ?? "Tutor"}</p>
                      <p className="text-sm text-white/60">
                        {tutor.university?.name ?? "University"}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-white/70">
                    {tutor.bio?.slice(0, 140) ?? "Verified peer tutor on standby."}
                  </p>
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/50">
                    ⭐ {tutor._count.reviewsReceived} reviews
                  </p>
                </Link>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
