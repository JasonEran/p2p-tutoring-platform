import Link from "next/link";

import prisma from "@/lib/prisma";

const TRUSTED_UNIS = ["MIT", "NUS", "Stanford"];

const HOW_IT_WORKS = [
  {
    title: "Search",
    description: "Tell our AI what you need help with.",
  },
  {
    title: "Book",
    description: "Schedule a session with a verified peer.",
  },
  {
    title: "Learn",
    description: "Meet in our virtual classroom and ace your exam.",
  },
];

export default async function LandingPage() {
  const featuredTutors = await prisma.user.findMany({
    where: {
      role: "TUTOR",
      isVerified: true,
    },
    take: 3,
    orderBy: {
      reviewsReceived: {
        _count: "desc",
      },
    },
    include: {
      university: true,
      _count: {
        select: { reviewsReceived: true },
      },
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-slate-100 text-slate-900">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 py-16 lg:py-20">
        <HeroSection />

        <section className="rounded-3xl border border-white/70 bg-white/80 p-8 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur">
          <header className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-500">
                Verified Experts
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-slate-900">
                Meet Our Top Tutors
              </h2>
              <p className="mt-2 text-slate-500">
                These peer tutors earned straight As and passed our transcript verification.
              </p>
            </div>
            <Link
              href="/search"
              className="rounded-full border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              Browse All Tutors
            </Link>
          </header>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {featuredTutors.length === 0 ? (
              <div className="col-span-3 rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
                Verified tutors will appear here once they join the platform.
              </div>
            ) : (
              featuredTutors.map((tutor) => (
                <Link
                  key={tutor.id}
                  href={`/tutors/${tutor.id}`}
                  className="group flex flex-col rounded-2xl border border-transparent bg-white/90 p-6 shadow-sm transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                >
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-lg font-semibold text-indigo-600">
                      {tutor.name?.split(" ").map((part) => part[0]).join("") ?? "TU"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-base font-semibold text-slate-900">
                          {tutor.name ?? "Verified Tutor"}
                        </p>
                        <span className="flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-sky-600">
                          <span className="h-2 w-2 rounded-full bg-sky-500" />
                          Verified
                        </span>
                      </div>
                      <p className="text-sm text-slate-500">
                        {tutor.university?.name ?? "University"}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600">
                    ⭐ 5.0 ({tutor._count.reviewsReceived} reviews)
                  </p>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-3xl border border-white/70 bg-white p-8 shadow-sm">
          <h2 className="text-2xl font-semibold text-slate-900">How It Works</h2>
          <p className="mt-2 text-slate-500">
            We guide every student through a simple, high-trust tutoring journey.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => (
              <div
                key={step.title}
                className="rounded-2xl border border-slate-100 bg-slate-50/50 p-6"
              >
                <div className="text-sm font-semibold text-indigo-500">
                  Step {index + 1}
                </div>
                <h3 className="mt-2 text-xl font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{step.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-white/70 bg-indigo-950 text-white">
          <div className="grid gap-8 p-8 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold uppercase tracking-widest text-indigo-300">
                Trust & Safety
              </p>
              <h2 className="mt-4 text-3xl font-semibold">
                Verified Students. Real A-grade results.
              </h2>
              <p className="mt-4 text-indigo-100">
                We verify every tutor&apos;s transcript before they go live. Only students who scored
                an A (or equivalent) in the course they teach are allowed on the platform.
              </p>
              <p className="mt-2 text-indigo-100">
                Pair that with ongoing quality reviews and session recordings, and you get a learning
                experience that investors and university administrators trust.
              </p>
            </div>
            <div className="rounded-2xl border border-indigo-800 bg-indigo-900/60 p-6">
              <div className="flex items-center gap-3 text-sm font-semibold text-indigo-200">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-800 text-lg">
                  🔒
                </span>
                Multi-step verification
              </div>
              <ul className="mt-4 space-y-3 text-sm text-indigo-100">
                <li>• Transcript upload & human review</li>
                <li>• University email confirmation</li>
                <li>• Ongoing quality checks after every session</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-transparent bg-slate-900 p-10 text-white shadow-lg shadow-slate-900/10">
          <div className="flex flex-col items-center gap-6 text-center">
            <h2 className="text-3xl font-semibold">Ready to Start?</h2>
            <p className="max-w-2xl text-slate-200">
              Whether you want to book your first session or join as a tutor, P2P Tutors gives you
              the trusted launchpad to level up your academic journey.
            </p>
            <Link
              href="/register"
              className="rounded-full bg-white px-6 py-3 text-base font-semibold text-slate-900 transition hover:bg-slate-100"
            >
              Get Started
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function HeroSection() {
  return (
    <section className="rounded-[40px] border border-white/70 bg-gradient-to-br from-indigo-50 via-white to-slate-50 p-10 shadow-[0_45px_100px_rgba(105,112,255,0.15)]">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">
            Peer-to-peer excellence
          </p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight text-slate-900 lg:text-5xl">
            Master Your Grades with Verified Peer Tutors.
          </h1>
          <p className="mt-4 text-lg text-slate-600">
            AI-matched tutors from your university who aced the exact same course.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/search"
              className="rounded-full bg-indigo-600 px-8 py-3 text-lg font-semibold text-white shadow-xl shadow-indigo-200 transition hover:bg-indigo-500"
            >
              Find a Tutor Now
            </Link>
            <Link
              href="/register"
              className="rounded-full border border-slate-200 px-8 py-3 text-lg font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
            >
              Become a Tutor
            </Link>
          </div>

          <div className="mt-10">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Trusted by students from
            </p>
            <div className="mt-3 flex items-center gap-6 text-base font-semibold text-slate-500">
              {TRUSTED_UNIS.map((uni) => (
                <span
                  key={uni}
                  className="rounded-full border border-slate-200 px-4 py-1 text-sm text-slate-600"
                >
                  {uni}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-white bg-white/80 p-6 shadow-inner">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            Why students switch to P2P Tutors
          </h3>
          <ul className="mt-6 space-y-4 text-slate-700">
            <li className="rounded-2xl border border-slate-200 p-4">
              <p className="text-base font-semibold text-slate-900">Course-matched results</p>
              <p className="mt-1 text-sm text-slate-600">
                We use pgvector + AI to match you with peers who already excelled in the exact same syllabus.
              </p>
            </li>
            <li className="rounded-2xl border border-slate-200 p-4">
              <p className="text-base font-semibold text-slate-900">Schedule in minutes</p>
              <p className="mt-1 text-sm text-slate-600">
                Integrated bookings, Stripe payments, and automatic calendar invites keep things simple.
              </p>
            </li>
            <li className="rounded-2xl border border-slate-200 p-4">
              <p className="text-base font-semibold text-slate-900">Built for trust</p>
              <p className="mt-1 text-sm text-slate-600">
                Verified transcripts, reviews, and AI lesson plans ensure every session feels premium.
              </p>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
