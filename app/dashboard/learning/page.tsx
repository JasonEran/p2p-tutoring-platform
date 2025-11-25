'use client';

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import SessionList, { type DashboardSession } from "@/components/dashboard/SessionList";

export default function LearningDashboardPage() {
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAuthError("You must be signed in to view learning data.");
          setUserId("");
          return;
        }
        const data = await response.json().catch(() => null);
        const id = typeof data?.user?.id === "string" ? data.user.id : "";
        if (!id) {
          setAuthError("Unable to determine the current user.");
        } else {
          setUserId(id);
          setAuthError(null);
        }
      } catch (err) {
        console.error("Failed to load auth session", err);
        setAuthError("Failed to load your account. Please refresh.");
        setUserId("");
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuth();
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/my/sessions");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "Failed to load sessions.");
      }
      const data = (await response.json()) as DashboardSession[];
      setSessions(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const learningSessions = useMemo(
    () => sessions.filter((session) => session.studentId === userId),
    [sessions, userId],
  );

  const upcomingLearning = useMemo(
    () => learningSessions.filter((session) => session.status !== "CANCELLED"),
    [learningSessions],
  );

  const reviewHistory = useMemo(
    () => learningSessions.filter((session) => session.review),
    [learningSessions],
  );

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Loading your learner dashboard...
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-6 text-center text-sm text-yellow-800">
        {authError ?? "We couldn't find your account. Please sign in again."}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-blue-900">Plan Your Next Learning Sprint</h2>
            <p className="text-sm text-blue-800">Jump back into tutoring, Q&A, or profile updates.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide">
            <Link
              href="/search"
              className="rounded-full bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
            >
              Find Tutors
            </Link>
            <Link
              href="/forum"
              className="rounded-full border border-blue-200 px-4 py-2 text-blue-700 transition hover:bg-white"
            >
              Community Q&A
            </Link>
            <Link
              href="/settings"
              className="rounded-full border border-blue-200 px-4 py-2 text-blue-700 transition hover:bg-white"
            >
              Update Profile
            </Link>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Upcoming Sessions</h2>
          <Link
            href="/search"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-gray-900"
          >
            Book More Time
          </Link>
        </div>
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading sessions...</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <SessionList
            context="learning"
            sessions={upcomingLearning}
            emptyState={
              <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                You haven&apos;t booked any sessions yet.
              </div>
            }
          />
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Review History</h2>
          <span className="text-sm text-gray-500">Feedback you&apos;ve left for tutors</span>
        </div>
        {reviewHistory.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">You haven&apos;t reviewed any sessions yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {reviewHistory.map((session) => (
              <article
                key={session.id}
                className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <p className="text-base font-semibold text-gray-900">
                    ? {session.review?.rating.toFixed(1)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {session.course?.title ?? "Course"}
                  </p>
                </div>
                <p className="mt-2 text-sm text-gray-600">
                  {session.review?.comment?.trim()
                    ? session.review?.comment
                    : "No written comment provided."}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
