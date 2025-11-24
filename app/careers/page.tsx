const openings = [
  {
    title: "Campus Ambassador – MIT",
    location: "Cambridge, MA (On campus)",
    description:
      "Lead pilot cohorts, gather syllabus data, and host micro-events that bring tutors and learners together.",
  },
  {
    title: "Full Stack Engineer",
    location: "Remote / Singapore",
    description:
      "Own critical product surfaces across Next.js, Prisma, and Agora to keep sessions reliable at scale.",
  },
  {
    title: "Growth Hacker",
    location: "San Francisco or Remote",
    description:
      "Design experiments that convert waitlist demand into recurring bookings. You're fluent in funnels and community.",
  },
];

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-12">
        <section className="space-y-5 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-emerald-300">
            We&apos;re hiring
          </p>
          <h1 className="text-4xl font-semibold text-white md:text-5xl">
            Build the Future of Education
          </h1>
          <p className="mx-auto max-w-3xl text-lg text-slate-300">
            AetherNex is a remote-first team shipping fast from dorm rooms,
            research labs, and coffee shops across the globe. If you thrive on zero
            to one bets, this is your playground.
          </p>
        </section>

        <section className="grid gap-6">
          {openings.map((role) => (
            <article
              key={role.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-lg shadow-black/20"
            >
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-white">
                    {role.title}
                  </h2>
                  <p className="text-sm text-emerald-200">{role.location}</p>
                </div>
                <span className="rounded-full border border-white/20 px-4 py-1 text-xs uppercase tracking-wide text-slate-200">
                  Now hiring
                </span>
              </div>
              <p className="mt-4 text-slate-300">{role.description}</p>
            </article>
          ))}
        </section>

        <section className="rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-600/30 via-fuchsia-600/30 to-orange-500/20 p-10 text-center">
          <h2 className="text-2xl font-semibold text-white">
            Ready to ship with us?
          </h2>
          <p className="mt-3 text-slate-100">
            Send a short note and your resume or portfolio to{" "}
            <a
              href="mailto:careers@aethernex.com"
              className="font-semibold text-white underline decoration-emerald-300/70 decoration-2 underline-offset-4"
            >
              careers@aethernex.com
            </a>{" "}
            — tell us about a moment when you moved learning forward.
          </p>
        </section>
      </div>
    </div>
  );
}
