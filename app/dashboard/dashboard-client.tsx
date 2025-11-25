'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

type Session = {
  id: string;
  studentId: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: string;
  course?: { id: string; title: string; code: string } | null;
  tutor?: { id: string; name: string | null; email?: string | null } | null;
  student?: { id: string; name: string | null; email?: string | null } | null;
  review?: { id: string; rating: number; comment?: string | null } | null;
};

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  PENDING: { bg: "bg-yellow-100", text: "text-yellow-800", label: "Pending" },
  CONFIRMED: { bg: "bg-green-100", text: "text-green-800", label: "Confirmed" },
  COMPLETED: { bg: "bg-blue-100", text: "text-blue-800", label: "Completed" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-800", label: "Cancelled" },
};

export default function DashboardClient() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [userRole, setUserRole] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAuth = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAuthError("You must be signed in to view your sessions.");
          setUserId("");
          return;
        }
        const data = await response.json().catch(() => null);
        const id = typeof data?.user?.id === "string" ? data.user.id : "";
        const role = typeof data?.user?.role === "string" ? data.user.role : null;
        if (!id) {
          setAuthError("Unable to determine the current user.");
        } else {
          setUserId(id);
          setAuthError(null);
        }
        setUserRole(role);
      } catch (err) {
        console.error("Failed to load auth session", err);
        setAuthError("Failed to load your account. Please refresh.");
        setUserId("");
        setUserRole(null);
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuth();
  }, []);

  useEffect(() => {
    if (!authLoading && userRole === "ADMIN") {
      router.replace("/admin");
    }
  }, [authLoading, userRole, router]);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/my/sessions");
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data?.error ?? "Failed to load sessions.");
      }
      const data = (await response.json()) as Session[];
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

  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
    [],
  );

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Invalid date";
    return formatter.format(date);
  };

  const learningSessions = useMemo(
    () => sessions.filter((session) => session.studentId === userId),
    [sessions, userId],
  );

  const teachingSessions = useMemo(
    () => sessions.filter((session) => session.tutorId === userId),
    [sessions, userId],
  );

  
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
        throw new Error(
          typeof data?.error === "string" ? data.error : "Failed to update session.",
        );
      }

      const updated = (await response.json()) as Session;
      setSessions((prev) => prev.map((session) => (session.id === updated.id ? updated : session)));
    } catch (err) {
      console.error("Unable to update session status.", err);
      setError(err instanceof Error ? err.message : "Unable to update session status.");
    } finally {
      setActionLoading(null);
    }
  };

const renderSessionList = (data: Session[], context: "learning" | "teaching") => {
    if (data.length === 0) {
      return null;
    }
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.map((session) => {
          const statusStyle =
            STATUS_STYLES[session.status] ?? STATUS_STYLES.PENDING;
          const partner =
            context === "teaching"
              ? session.student?.name ?? session.student?.email ?? "Student"
              : session.tutor?.name ?? session.tutor?.email ?? "Tutor";
          return (
            <article
              key={session.id}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-gray-400">
                    {session.course?.code ?? "Course"}
                  </p>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {session.course?.title ?? "Untitled Course"}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {context === "teaching" ? "Student" : "Tutor"}: {partner}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
                >
                  {statusStyle.label}
                </span>
              </div>
              <div className="mt-4 text-sm text-gray-600">
                <p>Starts: {formatDate(session.startTime)}</p>
                <p className="text-xs text-gray-400">
                  Ends: {formatDate(session.endTime)}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Loading your account...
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

  const learningUpcoming = learningSessions.filter(
    (session) => session.status !== "CANCELLED",
  );
  const reviewHistory = learningSessions.filter((session) => session.review);
  const teachingUpcoming = teachingSessions.filter(
    (session) => session.status !== "CANCELLED",
  );
  const teachingRequests = teachingSessions.filter(
    (session) => session.status === "PENDING",
  );

  const summaryCards = [
    {
      label: "Learning Sessions",
      value: learningUpcoming.length,
      caption: "Next 14 days",
    },
    {
      label: "Teaching Sessions",
      value: teachingUpcoming.length,
      caption: "Confirmed classes",
    },
    {
      label: "Pending Requests",
      value: teachingRequests.length,
      caption: "Need your response",
    },
  ];

  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-3">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-xs uppercase tracking-wide text-gray-400">
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-gray-900">
              {card.value}
            </p>
            <p className="text-xs text-gray-500">{card.caption}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Upcoming Learning Sessions
          </h2>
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
        ) : learningUpcoming.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
            You haven&apos;t booked any sessions yet.
          </div>
        ) : (
          renderSessionList(learningUpcoming, "learning")
        )}
      </section>

      {userRole === "TUTOR" ? (
        <>
          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Upcoming Teaching Schedule
              </h2>
              <div className="flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide">
                <Link
                  href="/dashboard/schedule"
                  className="rounded-full bg-slate-900 px-4 py-2 text-white"
                >
                  Availability
                </Link>
                <Link
                  href={`/tutors/${userId}`}
                  className="rounded-full border border-gray-200 px-4 py-2 text-slate-700"
                >
                  Public Profile
                </Link>
              </div>
            </div>
            {loading ? (
              <p className="mt-4 text-sm text-gray-500">Loading sessions...</p>
            ) : error ? (
              <p className="mt-4 text-sm text-red-600">{error}</p>
            ) : teachingUpcoming.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
                <p className="text-sm text-gray-500">No upcoming classes.</p>
                <p className="text-xs text-gray-400">
                  Share your profile to get booked sooner.
                </p>
              </div>
            ) : (
              renderSessionList(teachingUpcoming, "teaching")
            )}
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">
                Requests Requiring Action
              </h2>
              <span className="text-sm text-gray-500">
                Confirm or decline new bookings
              </span>
            </div>
            {teachingRequests.length === 0 ? (
              <p className="mt-4 text-sm text-gray-500">No pending requests.</p>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {teachingRequests.map((session) => {
                  const statusStyle =
                    STATUS_STYLES[session.status] ?? STATUS_STYLES.PENDING;
                  const studentName =
                    session.student?.name ??
                    session.student?.email ??
                    "Assigned Student";
                  return (
                    <article
                      key={session.id}
                      className="rounded-2xl border border-gray-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs uppercase tracking-wide text-gray-400">
                            {session.course?.code ?? "Course"}
                          </p>
                          <h3 className="text-lg font-semibold text-gray-900">
                            {session.course?.title ?? "Untitled Course"}
                          </h3>
                          <p className="text-sm text-gray-500">
                            Student: {studentName}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle.bg} ${statusStyle.text}`}
                        >
                          {statusStyle.label}
                        </span>
                      </div>
                      <div className="mt-3 text-sm text-gray-600">
                        <p>Starts: {formatDate(session.startTime)}</p>
                        <p className="text-xs text-gray-400">
                          Ends: {formatDate(session.endTime)}
                        </p>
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
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Review History</h2>
          <span className="text-sm text-gray-500">
            Feedback you&apos;ve left for tutors
          </span>
        </div>
        {reviewHistory.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            You haven&apos;t reviewed any sessions yet.
          </p>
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
