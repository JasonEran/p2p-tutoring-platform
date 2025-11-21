'use client';

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

type SessionDetail = {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  review?: { id: string } | null;
  tutor?: { id: string; name: string | null } | null;
  course?: { id: string; title: string; code: string } | null;
};

export default function ReviewSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = typeof params?.id === "string" ? params.id : "";
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError("Missing session id.");
      setLoading(false);
      return;
    }

    const loadSession = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/my/sessions/${sessionId}`);
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            typeof data?.error === "string" ? data.error : "Failed to load session.",
          );
        }

        const data = (await response.json()) as SessionDetail;
        setSession(data);
        setError(null);
        if (data.review) {
          setError("You have already reviewed this session.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [sessionId]);

  const canSubmit = useMemo(() => {
    if (!session || session.review) return false;
    const endTime = new Date(session.endTime).getTime();
    const now = Date.now();
    return session.status === "COMPLETED" || endTime <= now;
  }, [session]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sessionId) return;
    if (!canSubmit) {
      setError("This session cannot be reviewed.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          rating,
          comment,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to submit review.",
        );
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-8 shadow">
          Loading session details...
        </div>
      </div>
    );
  }

  if (!session || error) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700 shadow">
          {error ?? "Session not found."}
          <div className="mt-4">
            <Link
              href="/dashboard"
              className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Session Review
          </p>
          <h1 className="text-3xl font-semibold text-gray-900">
            How was your session with {session.tutor?.name ?? "this tutor"}?
          </h1>
          <p className="mt-4 text-sm text-gray-500">
            We share reviews with future students to help them find the right tutor.
          </p>

          <div className="mt-6 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-600">
            <p className="font-semibold text-gray-900">
              {session.course?.title ?? "Untitled Course"}
            </p>
            <p>{session.course?.code}</p>
            <p className="text-xs text-gray-500">
              Start: {new Date(session.startTime).toLocaleString()}
            </p>
            <p className="text-xs text-gray-500">
              End: {new Date(session.endTime).toLocaleString()}
            </p>
          </div>
        </section>

        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Rating
              </label>
              <div className="mt-2 flex gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const isActive = rating === value;
                  return (
                    <button
                      type="button"
                      key={value}
                      onClick={() => setRating(value)}
                      className="h-12 w-12 rounded-full border text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-green-300"
                      style={{
                        border: "2px solid #111827",
                        backgroundColor: isActive ? "#22c55e" : "#ffffff",
                        color: isActive ? "#ffffff" : "#111827",
                      }}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Share details about the session
              </label>
              <textarea
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                rows={5}
                placeholder="What went well? What could be improved?"
                className="mt-2 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
              />
              <p className="mt-1 text-xs text-gray-500">
                Your review helps other students decide if this tutor is a fit for them.
              </p>
            </div>

            {error ? (
              <p className="text-sm text-red-600">{error}</p>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="rounded-full border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-gray-900"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
