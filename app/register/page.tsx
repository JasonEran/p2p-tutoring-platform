'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type University = {
  id: string;
  name: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "TUTOR">("STUDENT");
  const [universityId, setUniversityId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [universities, setUniversities] = useState<University[]>([]);
  const [loadingUniversities, setLoadingUniversities] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const loadUniversities = async () => {
      try {
        const response = await fetch("/api/university");
        if (!response.ok) {
          throw new Error("Failed to load universities.");
        }
        const data = (await response.json()) as University[];
        setUniversities(data);
        setFetchError(null);
      } catch (error) {
        setFetchError(
          error instanceof Error ? error.message : "Unexpected error.",
        );
      } finally {
        setLoadingUniversities(false);
      }
    };

    loadUniversities();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (!name || !email || !password || !universityId || !inviteCode) {
      setFormError("All fields are required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          universityId,
          inviteCode,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to create account.",
        );
      }

      router.push("/login?registered=1");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Unexpected error.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
      <div className="mx-auto w-full max-w-xl rounded-3xl border border-gray-200 bg-white p-8 shadow-lg">
        <h1 className="text-3xl font-semibold text-gray-900">
          Create an Account
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          Join P2P Tutors to connect with peers, book sessions, and stay ahead.
        </p>

        {fetchError ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {fetchError}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Invite Code (Required)
            </label>
            <input
              type="text"
              value={inviteCode}
              onChange={(event) => setInviteCode(event.target.value)}
              placeholder="Enter your invite code..."
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Role
            </label>
            <select
              value={role}
              onChange={(event) =>
                setRole(event.target.value === "TUTOR" ? "TUTOR" : "STUDENT")
              }
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
            >
              <option value="STUDENT">I am a Student</option>
              <option value="TUTOR">I want to be a Tutor</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              University
            </label>
            <select
              value={universityId}
              onChange={(event) => setUniversityId(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              disabled={loadingUniversities}
              required
            >
              <option value="" disabled>
                {loadingUniversities ? "Loading..." : "Select your university"}
              </option>
              {universities.map((university) => (
                <option key={university.id} value={university.id}>
                  {university.name}
                </option>
              ))}
            </select>
          </div>

          {formError ? (
            <p className="text-sm text-red-600">{formError}</p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || loadingUniversities}
            className="w-full rounded-full bg-[var(--color-primary)] px-4 py-3 text-base font-semibold text-white shadow transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating Account..." : "Sign Up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
