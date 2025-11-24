import Link from "next/link";
import { getServerSession } from "next-auth";

import SearchHero from "@/components/home/SearchHero";
import WaitlistForm from "@/components/waitlist-form";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

const FALLBACK_TUTORS = [
  {
    id: "demo-alex",
    name: "Alex Chen",
    bio: "MIT EECS senior · TA for 6.006 · loves algorithm workshops.",
    university: { name: "MIT" },
    avatarUrl: null,
    courses: 4,
    reviews: 32,
    isDemo: true,
  },
  {
    id: "demo-sarah",
    name: "Sarah Lim",
    bio: "NUS CS + Math double major helping CS1010 freshmen every semester.",
    university: { name: "NUS" },
    avatarUrl: null,
    courses: 3,
    reviews: 25,
    isDemo: true,
  },
  {
    id: "demo-david",
    name: "David Park",
    bio: "Stanford MS&E student coaching EE263 & ML electives.",
    university: { name: "Stanford" },
    avatarUrl: null,
    courses: 5,
    reviews: 41,
    isDemo: true,
  },
];

export default async function LandingPage() {
  const session = await getServerSession(authOptions);

  const [liveCourses, liveTutors] = await Promise.all([
    prisma.course.findMany({
      select: { code: true, title: true },
      take: 10,
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: { role: "TUTOR", isVerified: true },
      include: {
        university: true,
        teachableCourses: { select: { id: true } },
        _count: { select: { reviewsReceived: true } },
      },
      orderBy: [
        { reviewsReceived: { _count: "desc" } },
        { createdAt: "desc" },
      ],
      take: 4,
    }),
  ]);

  const courseCountPromise = prisma.course.count();
  const tutorCountPromise = prisma.user.count({
    where: { role: "TUTOR", isVerified: true },
  });
  const [courseCount, tutorCount] = await Promise.all([
    courseCountPromise,
    tutorCountPromise,
  ]);

  const recommendedSet = Array.from(
    new Set(
      liveCourses
        .map((course) => {
          const label =
            course.title?.trim() && course.title.trim().length > 0
              ? course.title.trim()
              : course.code?.trim() ?? "";
          return label.length > 0 ? label : null;
        })
        .filter(Boolean),
    ),
  );
  const recommendedCodes =
    recommendedSet.slice(0, 3).length > 0
      ? recommendedSet.slice(0, 3)
      : ["MIT 6.006", "NUS CS1010", "Linear Algebra"];

  const tutorsToDisplay =
    liveTutors.length >= 3
      ? liveTutors.map((tutor) => ({
          id: tutor.id,
          name: tutor.name ?? "Tutor",
          bio:
            tutor.bio?.trim() ??
            "Verified peer tutor ready to jump on a session.",
          university: { name: tutor.university?.name ?? "University" },
          avatarUrl: tutor.avatarUrl,
          courses: tutor.teachableCourses.length,
          reviews: tutor._count.reviewsReceived,
          isDemo: false,
        }))
      : FALLBACK_TUTORS;

  const isLoggedIn = Boolean(session?.user?.id);
  const userName = session?.user?.name ?? "Dashboard";
  const userRole =
    typeof session?.user?.role === "string" ? session.user.role : null;
  const primaryDashboardHref = userRole === "TUTOR" ? "/tutor" : "/dashboard";
  const primaryDashboardLabel =
    userRole === "TUTOR" ? "Go to Tutor Console" : "Go to Dashboard";

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="sticky top-0 z-30 border-b border-white/20 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-semibold tracking-tight">
            P2P Tutors
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium text-slate-200">
            {isLoggedIn ? (
              <>
                <Link
                  href={primaryDashboardHref}
                  className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
                >
                  {primaryDashboardLabel}
                </Link>
                <div className="flex items-center gap-2 rounded-full border border-white/20 px-3 py-1">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-semibold">
                    {userName
                      .split(" ")
                      .map((chunk) => chunk[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <span>{userName}</span>
                </div>
              </>
            ) : (
              <>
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
                <Link
                  href="/register"
                  className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/40"
                >
                  Register (Invite Only)
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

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
                Don&apos;t just search keywords. Search your syllabus.
              </p>
              <SearchHero recommendedCodes={recommendedCodes} />
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-inner">
              <WaitlistForm variant="card" />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 text-sm font-semibold text-white/80 shadow-lg md:flex md:items-center md:justify-between">
          <p>📚 {courseCount} Courses Indexed</p>
          <p>🎓 {tutorCount} Verified Tutors</p>
          <p>🚀 Alpha Stage (Invite Only)</p>
        </section>

        <section className="rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
            How it works
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white">
            Stop Searching Keywords. Start Matching Syllabus.
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">🔍</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Upload or Search</h3>
              <p className="mt-2 text-sm text-white/70">
                Drop in your syllabus PDF or type the course code you need help with.
              </p>
            </article>
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">✨</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Vector Matching</h3>
              <p className="mt-2 text-sm text-white/70">
                Our AI converts your syllabus into embeddings and matches you to peers from the same
                lecture.
              </p>
            </article>
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">🏆</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Ace Your Exam</h3>
              <p className="mt-2 text-sm text-white/70">
                Meet in our classroom, sync calendars, and walk into exams already prepped.
              </p>
            </article>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-lg">
          <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                Featured Tutors
              </p>
              <h2 className="text-3xl font-semibold text-white">
                Real peers you can book this week
              </h2>
              <p className="text-sm text-white/70">
                Pulling directly from the live database. If no one&apos;s verified yet, we still show
                what demo profiles look like.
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
            {tutorsToDisplay.map((tutor) => (
              <Link
                key={tutor.id}
                href={tutor.isDemo ? "/register" : `/tutors/${tutor.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:-translate-y-1 hover:border-white/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-lg font-semibold text-white">
                    {tutor.name
                      ?.split(" ")
                      .map((part) => part[0])
                      .join("") ?? "PT"}
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-white">{tutor.name}</p>
                    <p className="text-sm text-white/60">
                      {tutor.university?.name ?? "University"}
                    </p>
                  </div>
                  {tutor.isDemo ? (
                    <span className="ml-auto rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">
                      Demo Profile
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-white/70">{tutor.bio}</p>
                <div className="flex items-center gap-4 text-xs font-semibold uppercase tracking-wide text-white/50">
                  <span>⭐ {tutor.reviews} reviews</span>
                  <span>📘 {tutor.courses} courses</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
            Why Choose Peers?
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white">The Peer Advantage</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">✅</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Context Aware</h3>
              <p className="mt-2 text-sm text-white/70">
                They know your professor&apos;s tricky exam style and share the same lecture notes.
              </p>
            </article>
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">💸</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Affordable</h3>
              <p className="mt-2 text-sm text-white/70">
                Peer sessions cost less than agencies, so more students can afford personalized help.
              </p>
            </article>
            <article className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <p className="text-2xl">🔒</p>
              <h3 className="mt-3 text-lg font-semibold text-white">Verified</h3>
              <p className="mt-2 text-sm text-white/70">
                We only approve tutors with documented A-grade transcripts for the course they teach.
              </p>
            </article>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-lg">
          <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
            Ready to join?
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white">Private Beta for MIT & NUS</h2>
          <p className="mt-2 text-sm text-white/70">
            Enter the invite code in the registration form to secure your seat ahead of launch.
          </p>
          <section className="mt-8 rounded-3xl border border-white/10 bg-slate-900 p-8 text-left">
            <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
              Frequently Asked Questions
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-white">FAQ</h2>
            <div className="mt-6 space-y-5 text-sm text-white/70">
              <div>
                <p className="text-base font-semibold text-white">
                  How do you verify tutors actually scored an A?
                </p>
                <p className="mt-1">
                  Every tutor uploads an official transcript for manual review before going live, and we
                  keep monitoring reviews afterward.
                </p>
              </div>
              <div>
                <p className="text-base font-semibold text-white">Is payment secure?</p>
                <p className="mt-1">
                  All checkout flows run through Stripe, so your card data never touches our servers.
                </p>
              </div>
              <div>
                <p className="text-base font-semibold text-white">
                  Can I be both a student and a tutor?
                </p>
                <p className="mt-1">
                  Yes. Many users start as students needing help, then apply to tutor the courses they
                  later ace.
                </p>
              </div>
            </div>
          </section>
          <Link
            href="/register"
            className="mt-5 inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg transition hover:bg-slate-100"
          >
            Use Invite Code to Register
          </Link>
        </section>
      </main>
    </div>
  );
}
