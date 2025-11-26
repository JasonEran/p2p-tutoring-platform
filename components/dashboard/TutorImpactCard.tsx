'use client';

import { FileDown } from "lucide-react";

type TutorImpactStats = {
  students: number;
  hours: number;
  rating: number;
  skills?: string[];
};

const DEFAULT_SKILLS = [
  "Calculus Communication",
  "Python Debugging",
  "Exam Mindset Coaching",
];

export default function TutorImpactCard({ stats }: { stats: TutorImpactStats }) {
  const skills = stats.skills && stats.skills.length > 0 ? stats.skills : DEFAULT_SKILLS;

  return (
    <section className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 text-white shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-white/80">Tutor Impact</p>
          <h2 className="mt-2 text-2xl font-semibold">You&apos;re building a legacy</h2>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          <FileDown className="h-4 w-4" />
          Export to Resume
        </button>
      </div>
      <div className="mt-6 grid gap-4 text-center sm:grid-cols-3">
        <div>
          <p className="text-4xl font-semibold">{stats.students}</p>
          <p className="text-xs uppercase tracking-wide text-white/70">Total Students Helped</p>
        </div>
        <div>
          <p className="text-4xl font-semibold">{stats.hours.toFixed(1)}h</p>
          <p className="text-xs uppercase tracking-wide text-white/70">Hours Taught</p>
        </div>
        <div>
          <p className="text-4xl font-semibold">{stats.rating.toFixed(1)}</p>
          <p className="text-xs uppercase tracking-wide text-white/70">Average Rating</p>
        </div>
      </div>
      <div className="mt-6 rounded-2xl border border-white/20 bg-white/10 p-4 text-sm">
        <p className="text-xs uppercase tracking-[0.3em] text-white/80">Verified Skills</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span key={skill} className="rounded-full border border-white/30 px-3 py-1 text-xs font-semibold text-white">
              {skill}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
