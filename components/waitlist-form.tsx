'use client';

import Link from "next/link";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

const ROLE_OPTIONS = [
  { label: "Student", value: "STUDENT" },
  { label: "Tutor", value: "TUTOR" },
];

type Props = {
  variant?: "card" | "inline";
};

export default function WaitlistForm({ variant = "card" }: Props) {
  const [formState, setFormState] = useState({
    email: "",
    university: "",
    role: "STUDENT",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(
          typeof data?.error === "string" ? data.error : "Failed to join waitlist.",
        );
      }
      toast.success("You're on the list! 🎉");
      setFormState({ email: "", university: "", role: "STUDENT" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      id={variant === "card" ? "waitlist-form" : undefined}
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/10 p-5 text-white backdrop-blur"
    >
      <p className="text-sm font-semibold uppercase tracking-wide text-white/70">
        Early Access
      </p>
      <h3 className="text-2xl font-semibold text-white">Join the waitlist</h3>
      <p className="text-sm text-white/70">
        Get the invite code first and book tutors before the public launch.
      </p>
      <input
        type="email"
        placeholder="Email"
        required
        value={formState.email}
        onChange={(event) => setFormState((prev) => ({ ...prev, email: event.target.value }))}
        className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/60 focus:border-white/50 focus:outline-none"
      />
      <input
        type="text"
        placeholder="University"
        required
        value={formState.university}
        onChange={(event) =>
          setFormState((prev) => ({ ...prev, university: event.target.value }))
        }
        className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/60 focus:border-white/50 focus:outline-none"
      />
      <select
        value={formState.role}
        onChange={(event) =>
          setFormState((prev) => ({
            ...prev,
            role: event.target.value,
          }))
        }
        className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white focus:border-white/50 focus:outline-none"
      >
        {ROLE_OPTIONS.map((option) => (
          <option key={option.value} className="text-slate-900" value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={submitting}
        className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-white/70"
      >
        {submitting ? "Joining..." : "Join Waitlist"}
      </button>
      <p className="text-center text-xs text-white/70">
        Have an invite code?{" "}
        <Link href="/register" className="underline">
          Register directly here.
        </Link>
      </p>
    </form>
  );
}
