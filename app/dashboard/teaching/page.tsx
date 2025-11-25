'use client';

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import SessionList, { type DashboardSession } from "@/components/dashboard/SessionList";
import TutorImpactCard from "@/components/dashboard/TutorImpactCard";

export default function TeachingDashboardPage() {
  const [sessions, setSessions] = useState<DashboardSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const fetchAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setUserId("");
          setUserRole(null);
          return;
        }
        const data = await response.json().catch(() => null);
        const id = typeof data?.user?.id === "string" ? data.user.id : "";
        const role = typeof data?.user?.role === "string" ? data.user.role : null;
        setUserId(id);
        setUserRole(role);
      } catch (err) {
        console.error("Failed to load auth session", err);
        setUserId("");
        setUserRole(null);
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

  const teachingSessions = useMemo(
    () => sessions.filter((session) => session.tutorId === userId),
    [sessions, userId],
  );

  const upcomingClasses = useMemo(
    () => teachingSessions.filter((session) => session.status !== "CANCELLED"),
    [teachingSessions],
  );

  const pendingRequests = useMemo(
    () => teachingSessions.filter((session) => session.status === "PENDING"),
    [teachingSessions],
  );

  const tutorStats = useMemo(() => {
    const students = new Set(teachingSessions.map((session) => session.studentId)).size;
    const hours = teachingSessions.reduce((total, session) => {
      const start = new Date(session.startTime).getTime();
      const end = new Date(session.endTime).getTime();
      if (Number.isNaN(start) || Number.isNaN(end)) return total;
      return total + Math.max(0, end - start) / 3600000;
    }, 0);
    const ratings = teachingSessions
      .map((session) => session.review?.rating)
      .filter((rating): rating is number => typeof rating === "number");
    const avgRating = ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : 0;
    return {
      students,
      hours,
      rating: avgRating || 5,
    };
  }, [teachingSessions]);

  const handleStatusUpdate = async (
    sessionId: string,
    status: "CONFIRMED" | "CANCELLED",
  ) => {
    setActionLoading(`${sessionId}-${status}`);
    try {
      const response = await fetch(`/api/my/sessions/${sessionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "Failed to update session.");
      }

      const updated = (await response.json()) as DashboardSession;
      setSessions((prev) => prev.map((session) => (session.id === updated.id ? updated : session)));
    } catch (err) {
      console.error("Unable to update session", err);
      setError(err instanceof Error ? err.message : "Unable to update session.");
    } finally {
      setActionLoading(null);
    }
  };

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Loading tutor dashboard...
      </div>
    );
  }

  if (userRole !== "TUTOR") {
    return (
      <div className="rounded-3xl border border-dashed border-amber-300 bg-amber-50 p-8 text-center text-amber-900">
        <h2 className="text-2xl font-semibold">Share what you know</h2>
        <p className="mt-3 text-sm">
          Turn your A-grade notes into impact. Apply to become a verified tutor and start mentoring peers.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/register"
            className="rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-amber-700"
          >
            Become a Tutor
          </Link>
          <Link
            href="/forum"
            className="rounded-full border border-amber-200 px-5 py-2 text-sm font-semibold text-amber-800 hover:bg-white"
          >
            Help in Community
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <TutorImpactCard stats={tutorStats} />

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Upcoming Classes</h2>
            <p className="text-sm text-gray-500">Sessions where you&apos;re the tutor</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide">
            <Link
              href="/dashboard/schedule"
              className="rounded-full bg-slate-900 px-4 py-2 text-white"
            >
              Update Availability
            </Link>
            <Link
              href="/settings"
              className="rounded-full border border-gray-200 px-4 py-2 text-slate-700"
            >
              Edit Profile
            </Link>
          </div>
        </div>
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading sessions...</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : (
          <SessionList
            context="teaching"
            sessions={upcomingClasses}
            emptyState={
              <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
                No upcoming classes yet.
              </div>
            }
          />
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Pending Requests</h2>
          <span className="text-sm text-gray-500">Confirm or decline new bookings</span>
        </div>
        {pendingRequests.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">No pending requests.</p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {pendingRequests.map((session) => (
              <article key={session.id} className="rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-gray-400">
                      {session.course?.code ?? "Course"}
                    </p>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {session.course?.title ?? "Untitled Course"}
                    </h3>
                    <p className="text-sm text-gray-500">
                      Student: {session.student?.name ?? session.student?.email ?? "Assigned Student"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 text-sm text-gray-600">
                  <p>Starts: {new Date(session.startTime).toLocaleString()}</p>
                  <p className="text-xs text-gray-400">Ends: {new Date(session.endTime).toLocaleString()}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusUpdate(session.id, "CONFIRMED")}
                    disabled={actionLoading === `${session.id}-CONFIRMED`}
                    className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusUpdate(session.id, "CANCELLED")}
                    disabled={actionLoading === `${session.id}-CANCELLED`}
                    className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Decline
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
