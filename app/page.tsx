'use client';

import Link from "next/link";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

type WaitlistPayload = {
  email: string;
  university: string;
  role: string;
  course?: string;
  phone?: string;
};

const FUTURE_TUTORS = [
  {
    name: "Alex Chen",
    university: "MIT",
    course: "18.02 Multivariable Calculus",
    grade: "A+",
  },
  {
    name: "Sarah Lim",
    university: "NUS",
    course: "CS2103 Software Engineering",
    grade: "A+",
  },
  {
    name: "David Park",
    university: "Stanford",
    course: "EE263 Intro to Linear Systems",
    grade: "A+",
  },
];

export default function LandingPage() {
  const [isModalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<WaitlistPayload>({
    email: "",
    university: "",
    role: "STUDENT",
    course: "",
    phone: "",
  });
  const [modalSubmitting, setModalSubmitting] = useState(false);

  const [inlineState, setInlineState] = useState({
    email: "",
    university: "",
    role: "STUDENT",
  });
  const [inlineSubmitting, setInlineSubmitting] = useState(false);

  const submitWaitlist = async (
    payload: WaitlistPayload,
    reset: () => void,
    done: () => void,
  ) => {
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to save your spot.",
        );
      }

      toast.success("You're officially on the list!");
      reset();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      done();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-6 py-16 md:py-20">
        <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-10 shadow-[0_60px_120px_rgba(15,23,42,0.35)]">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-slate-300">
            <span className="rounded-full bg-white/10 px-3 py-1 text-[11px]">
              🚀 Launching at MIT, NUS & Stanford
            </span>
          </div>
          <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              <h1 className="text-4xl font-semibold leading-tight text-white md:text-5xl">
                Master Your Grades with Verified Peer Tutors
              </h1>
              <p className="mt-4 text-lg text-slate-300">
                AI-matched tutors from your university who aced the exact same course.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="rounded-full bg-white px-8 py-3 text-base font-semibold text-slate-900 shadow-lg shadow-white/20 transition hover:bg-slate-100"
                >
                  Join Early Access
                </button>
                <Link
                  href="#waitlist"
                  className="rounded-full border border-white/30 px-8 py-3 text-base font-semibold text-white transition hover:border-white/60"
                >
                  Learn More
                </Link>
              </div>
            </div>
            <CalloutCard />
          </div>
        </section>

        <ProblemSection />

        <section className="space-y-6">
          <header className="flex flex-col gap-3">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Future Tutors
            </p>
            <h2 className="text-3xl font-semibold text-white">
              Three peers you&apos;ll be able to book first
            </h2>
            <p className="text-slate-400">
              Verified transcripts. Perfect grades. Ready to jump on a call the moment we launch.
            </p>
          </header>
          <div className="grid gap-6 md:grid-cols-3">
            {FUTURE_TUTORS.map((tutor) => (
              <article
                key={tutor.name}
                className="rounded-2xl border border-white/10 bg-gradient-to-b from-slate-800 to-slate-900 p-5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold text-white">
                    {tutor.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-white">{tutor.name}</p>
                    <p className="text-sm text-slate-400">{tutor.university}</p>
                  </div>
                </div>
                <div className="mt-4 space-y-1 text-sm text-slate-300">
                  <p>{tutor.course}</p>
                  <p className="font-semibold text-white">Grade: {tutor.grade}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-4 w-full rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:border-white/50"
                >
                  Be the First to Book
                </button>
              </article>
            ))}
          </div>
        </section>

        <FounderStory />

        <ScarcitySection
          state={inlineState}
          setState={setInlineState}
          submitting={inlineSubmitting}
          onSubmit={(event) => {
            event.preventDefault();
            setInlineSubmitting(true);
            submitWaitlist(
              inlineState,
              () =>
                setInlineState({
                  email: "",
                  university: "",
                  role: "STUDENT",
                }),
              () => setInlineSubmitting(false),
            );
          }}
        />
      </main>

      {isModalOpen ? (
        <WaitlistModal
          onClose={() => setModalOpen(false)}
          state={modalState}
          setState={setModalState}
          submitting={modalSubmitting}
          onSubmit={(event) => {
            event.preventDefault();
            setModalSubmitting(true);
            submitWaitlist(
              modalState,
              () =>
                setModalState({
                  email: "",
                  university: "",
                  role: "STUDENT",
                  course: "",
                  phone: "",
                }),
              () => setModalSubmitting(false),
            );
          }}
        />
      ) : null}
    </div>
  );
}

function CalloutCard() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/10 p-6 text-sm text-slate-200">
      <h3 className="text-base font-semibold text-white">Why we built this</h3>
      <p className="mt-3 text-slate-300">
        Traditional tutoring is expensive and disconnected from your syllabus. Our waitlist gives you
        first access to AI-matched peers who sat beside you in lecture halls and can meet on your schedule.
      </p>
      <div className="mt-4 rounded-xl bg-white/10 p-4 text-xs uppercase tracking-wider text-slate-300">
        <p>
          Request early access → Match with peer tutors → Learn inside our virtual classroom →
          Collect A-grade results
        </p>
      </div>
    </div>
  );
}

function ProblemSection() {
  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-2xl shadow-black/40">
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            The Problem
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-white">Current tutoring sucks</h2>
          <div className="mt-6 space-y-4 text-sm text-slate-300">
            <p>❌ Professional tutors don&apos;t know your syllabus.</p>
            <p>❌ Marketplace tutors ghost right before finals.</p>
            <p>❌ Payment and scheduling is chaotic.</p>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            What we&apos;re building
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-white">P2P Tutors fixes this</h2>
          <div className="mt-6 space-y-4 text-sm text-slate-300">
            <p>✅ Peers who sat in your lecture.</p>
            <p>✅ Verified transcripts and automated reviews.</p>
            <p>✅ Stripe-powered payments and scheduling built in.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FounderStory() {
  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 to-slate-800 p-8 text-slate-200">
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        Why I Built This
      </p>
      <blockquote className="mt-4 text-lg text-white">
        “I failed my first CS midterm because I couldn’t find anyone who actually took the same class.
        So I built P2P Tutors to make sure nobody else has to learn the hard way.”
      </blockquote>
      <p className="mt-3 text-sm text-slate-400">— Founder, P2P Tutors</p>
    </section>
  );
}

function ScarcitySection({
  state,
  setState,
  submitting,
  onSubmit,
}: {
  state: { email: string; university: string; role: string };
  setState: (
    value:
      | { email: string; university: string; role: string }
      | ((prev: {
          email: string;
          university: string;
          role: string;
        }) => { email: string; university: string; role: string }),
  ) => void;
  submitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section
      id="waitlist"
      className="rounded-3xl border border-white/10 bg-slate-900 p-8 shadow-inner shadow-black/20"
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        Scarcity CTA
      </p>
      <h2 className="mt-2 text-3xl font-semibold text-white">Be Among the First 100 Users</h2>
      <p className="mt-2 text-slate-400">
        We’re opening common slots at MIT, NUS, and Stanford. Claim your spot before we hit capacity.
      </p>
      <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
        MIT: 23/100 | NUS: 17/100 | Stanford: 11/100
      </div>
      <form className="mt-6 grid gap-4 md:grid-cols-4" onSubmit={onSubmit}>
        <input
          type="email"
          placeholder="Email"
          required
          value={state.email}
          onChange={(event) =>
            setState((prev) => ({
              ...prev,
              email: event.target.value,
            }))
          }
          className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-white/40 focus:outline-none"
        />
        <input
          type="text"
          placeholder="University"
          required
          value={state.university}
          onChange={(event) =>
            setState((prev) => ({
              ...prev,
              university: event.target.value,
            }))
          }
          className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:border-white/40 focus:outline-none"
        />
        <select
          value={state.role}
          onChange={(event) =>
            setState((prev) => ({
              ...prev,
              role: event.target.value,
            }))
          }
          className="rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white focus:border-white/40 focus:outline-none"
        >
          <option className="text-slate-900" value="STUDENT">
            Student
          </option>
          <option className="text-slate-900" value="TUTOR">
            Tutor
          </option>
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-wait disabled:bg-white/70"
        >
          {submitting ? "Saving..." : "Claim My Spot"}
        </button>
      </form>
    </section>
  );
}

function WaitlistModal({
  onClose,
  state,
  setState,
  submitting,
  onSubmit,
}: {
  onClose: () => void;
  state: {
    email: string;
    university: string;
    role: string;
    course?: string;
    phone?: string;
  };
  setState: (
    value:
      | {
          email: string;
          university: string;
          role: string;
          course?: string;
          phone?: string;
        }
      | ((
          prev: {
            email: string;
            university: string;
            role: string;
            course?: string;
            phone?: string;
          },
        ) => {
          email: string;
          university: string;
          role: string;
          course?: string;
          phone?: string;
        }),
  ) => void;
  submitting: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 px-4 py-10">
      <div className="relative w-full max-w-lg rounded-3xl border border-white/15 bg-slate-900 p-8 shadow-2xl shadow-black/40">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-sm text-slate-400 transition hover:text-white"
        >
          Close ✕
        </button>
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Waitlist
        </p>
        <h2 className="mt-3 text-2xl font-semibold text-white">Join Early Access</h2>
        <p className="mt-2 text-sm text-slate-400">
          Be the first to book Alex, Sarah, David, and dozens of verified peers when we launch.
        </p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <input
            type="email"
            placeholder="Email"
            required
            value={state.email}
            onChange={(event) =>
              setState((prev) => ({
                ...prev,
                email: event.target.value,
              }))
            }
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
          />
          <input
            type="text"
            placeholder="University"
            required
            value={state.university}
            onChange={(event) =>
              setState((prev) => ({
                ...prev,
                university: event.target.value,
              }))
            }
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
          />
          <select
            value={state.role}
            onChange={(event) =>
              setState((prev) => ({
                ...prev,
                role: event.target.value,
              }))
            }
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white focus:border-white/40 focus:outline-none"
          >
            <option className="text-slate-900" value="STUDENT">
              Student
            </option>
            <option className="text-slate-900" value="TUTOR">
              Tutor
            </option>
          </select>
          <input
            type="text"
            placeholder="Course of interest"
            value={state.course}
            onChange={(event) =>
              setState((prev) => ({
                ...prev,
                course: event.target.value,
              }))
            }
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
          />
          <input
            type="tel"
            placeholder="Phone (optional)"
            value={state.phone}
            onChange={(event) =>
              setState((prev) => ({
                ...prev,
                phone: event.target.value,
              }))
            }
            className="w-full rounded-2xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-2xl bg-white py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-wait disabled:bg-white/70"
          >
            {submitting ? "Submitting..." : "Save My Spot"}
          </button>
        </form>
      </div>
    </div>
  );
}
