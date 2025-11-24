const team = [
  {
    name: "Maya Chen",
    title: "Co-founder & CEO",
    bio: "Product strategist who turned her struggles in freshman calculus into a mission to unlock peer expertise for every campus.",
    avatar: "https://i.pravatar.cc/160?img=32",
  },
  {
    name: "Leo Ramirez",
    title: "Co-founder & CTO",
    bio: "Systems engineer formerly at Stripe and Supabase, leading our AI matching, payments, and realtime infrastructure.",
    avatar: "https://i.pravatar.cc/160?img=15",
  },
  {
    name: "Nora Patel",
    title: "Head of Growth",
    bio: "Campus community builder who has scaled student ambassador programs across MIT, NUS, and Stanford.",
    avatar: "https://i.pravatar.cc/160?img=47",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto flex max-w-5xl flex-col gap-16">
        <section className="space-y-6 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-fuchsia-300">
            Our Mission
          </p>
          <h1 className="text-4xl font-semibold text-white md:text-5xl">
            Democratizing A-Grade Knowledge
          </h1>
          <p className="mx-auto max-w-3xl text-lg text-slate-300">
            We were once the students cramming for linear algebra exams at 2 a.m.
            What saved us wasn’t another YouTube playlist—it was the senior who
            sat beside us, decoded our professor’s quirks, and shared annotated
            problem sets. P2P Tutors is built to scale that moment of generosity
            across every university.
          </p>
        </section>

        <section className="grid gap-8 rounded-3xl border border-white/10 bg-white/5 p-10 md:grid-cols-2">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-white">Why we exist</h2>
            <p className="text-slate-300">
              Textbooks rarely match the exact syllabus, and professional tutors
              often teach generic lessons. We dreamed of a trusted network where
              seniors who already aced the class could coach you through the same
              lecture notes, labs, and trick questions.
            </p>
            <p className="text-slate-300">
              Today, our AI surfaces those verified peers in seconds, handles the
              scheduling logistics, and keeps every interaction accountable.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900 to-indigo-900 p-8">
            <h3 className="text-xl font-semibold text-white">
              What community means to us
            </h3>
            <ul className="space-y-3 text-slate-200">
              <li>🤝 Trust first: transcripts verified, identities confirmed.</li>
              <li>🧬 Hyper-relevant help: matches based on your syllabus vector embedding.</li>
              <li>⚡ Actionable insights: every session ends with an accountability recap.</li>
            </ul>
          </div>
        </section>

        <section>
          <p className="text-sm uppercase tracking-[0.3em] text-fuchsia-300">
            Team
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white">
            Humans behind the movement
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {team.map((member) => (
              <article
                key={member.name}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center"
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="mx-auto h-20 w-20 rounded-full border border-white/10 object-cover shadow-lg"
                />
                <h3 className="mt-4 text-xl font-semibold text-white">
                  {member.name}
                </h3>
                <p className="text-sm text-fuchsia-200">{member.title}</p>
                <p className="mt-3 text-sm text-slate-300">{member.bio}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
