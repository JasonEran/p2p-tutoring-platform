'use client';

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Session = {
  id: string;
  tutorId: string;
  studentId: string;
  startTime: string;
  endTime: string;
  status: string;
  course?: {
    id: string;
    title: string;
    code: string;
  } | null;
  tutor?: {
    id: string;
    name: string | null;
    email?: string | null;
  } | null;
  student?: {
    id: string;
    name: string | null;
    email?: string | null;
  } | null;
};

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  PENDING: {
    bg: "bg-yellow-100",
    text: "text-yellow-800",
    label: "Pending",
  },
  CONFIRMED: {
    bg: "bg-green-100",
    text: "text-green-800",
    label: "Confirmed",
  },
  COMPLETED: {
    bg: "bg-blue-100",
    text: "text-blue-800",
    label: "Completed",
  },
  CANCELLED: {
    bg: "bg-red-100",
    text: "text-red-800",
    label: "Cancelled",
  },
};

export default function TutorDashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [planState, setPlanState] = useState<
    Record<
      string,
      {
        loading: boolean;
        content?: string | null;
        error?: string | null;
      }
    >
  >({});
  const [userId, setUserId] = useState("");
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const fetchAuthSession = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setUserId("");
          return;
        }
        const data = await response.json().catch(() => null);
        const id =
          typeof data?.user?.id === "string" ? (data.user.id as string) : "";
        setUserId(id);
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuthSession();
  }, []);

  useEffect(() => {
    const fetchSessions = async () => {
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
    };

    fetchSessions();
  }, []);

  const teachingSessions = useMemo(() => {
    if (!userId) return [];
    return sessions.filter((session) => session.tutorId === userId);
  }, [sessions, userId]);

  const pendingCount = teachingSessions.filter(
    (session) => session.status === "PENDING",
  ).length;
  const upcomingCount = teachingSessions.filter((session) => {
    if (session.status === "CANCELLED") return false;
    const end = new Date(session.endTime).getTime();
    return end >= Date.now();
  }).length;

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }
    return date.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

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
          typeof data?.error === "string"
            ? data.error
            : "Failed to update session.",
        );
      }

      const updated = (await response.json()) as Session;
      setSessions((prev) =>
        prev.map((session) => (session.id === updated.id ? updated : session)),
      );
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Unable to update session status.",
      );
    } finally {
      setActionLoading(null);
    }
  };

  if (authLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
        Loading your teaching overview...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
        <p className="text-xs uppercase tracking-wide text-[var(--color-muted)]">
          Tutor Console
        </p>
        <h1 className="text-3xl font-semibold text-[var(--color-primary)]">
          Teaching Dashboard
        </h1>
        <p className="mt-4 text-sm text-[var(--color-text)]">
          Keep track of your incoming requests and upcoming sessions.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/search"
            className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#111827]"
          >
            Find Students
          </Link>
          <Link
            href="/inbox"
            className="rounded-full border border-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
          >
            Open Inbox
          </Link>
          <Link
            href="/forum"
            className="rounded-full border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            Community Q&A
          </Link>
          <Link
            href="/dashboard/schedule"
            className="rounded-full border border-emerald-200 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Manage Schedule
          </Link>
          <Link
            href="/settings"
            className="rounded-full border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)]"
          >
            Update Profile
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Total Sessions
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {teachingSessions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Pending Requests
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Upcoming Sessions
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {upcomingCount}
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Teaching Schedule
          </h2>
          <p className="text-sm text-gray-500">
            Accept or decline requests directly from here.
          </p>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading sessions...</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : teachingSessions.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            You don't have any teaching sessions yet.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {teachingSessions.map((session) => {
              const statusStyles =
                STATUS_STYLES[session.status] ?? STATUS_STYLES.PENDING;
              const studentName =
                session.student?.name ??
                session.student?.email ??
                "Assigned Student";

              return (
                <article
                  key={session.id}
                  className="flex flex-col rounded-2xl border border-gray-200 p-4"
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
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles.bg} ${statusStyles.text}`}
                    >
                      {statusStyles.label}
                    </span>
                  </div>
                  <div className="mt-3 text-sm text-gray-600">
                    <p>Starts: {formatDate(session.startTime)}</p>
                    <p className="text-xs text-gray-400">
                      Ends: {formatDate(session.endTime)}
                    </p>
                  </div>
                  {session.status === "PENDING" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(session.id, "CONFIRMED")}
                        disabled={actionLoading !== null}
                        className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(session.id, "CANCELLED")}
                        disabled={actionLoading !== null}
                        className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Decline
                      </button>
                    </div>
                  ) : session.status !== "CANCELLED" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(session.id, "CANCELLED")}
                        disabled={actionLoading !== null}
                        className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel Session
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setPlanState((prev) => ({
                            ...prev,
                            [session.id]: {
                              ...prev[session.id],
                              loading: true,
                              error: undefined,
                            },
                          }));
                          try {
                            const response = await fetch(
                              `/api/sessions/${session.id}/plan`,
                              { method: "POST" },
                            );
                            if (!response.ok) {
                              const data = await response.json().catch(() => ({}));
                              throw new Error(
                                typeof data?.error === "string"
                                  ? data.error
                                  : "Failed to generate plan.",
                              );
                            }
                            const data = (await response.json()) as {
                              plan?: string;
                            };
                            setPlanState((prev) => ({
                              ...prev,
                              [session.id]: {
                                loading: false,
                                content: data.plan ?? "Plan generated.",
                                error: undefined,
                              },
                            }));
                          } catch (err) {
                            setPlanState((prev) => ({
                              ...prev,
                              [session.id]: {
                                loading: false,
                                content: prev[session.id]?.content,
                                error:
                                  err instanceof Error
                                    ? err.message
                                    : "Unexpected error.",
                              },
                            }));
                          }
                        }}
                        disabled={planState[session.id]?.loading}
                        className="rounded-full bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {planState[session.id]?.loading
                          ? "Generating..."
                          : "⚡ AI Prep"}
                      </button>
                    </div>
                  ) : null}
                  {planState[session.id]?.error ? (
                    <p className="mt-2 text-xs text-red-600">
                      {planState[session.id]?.error}
                    </p>
                  ) : null}
                  {planState[session.id]?.content ? (
                    <div className="mt-3 rounded-2xl border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700">
                      <p className="mb-2 text-xs font-semibold text-gray-500">
                        AI Lesson Plan
                      </p>
                      <pre className="whitespace-pre-wrap text-xs">
                        {planState[session.id]?.content}
                      </pre>
                    </div>
                  ) : null}
                  {session.status === "CONFIRMED" ? (
                    <div className="mt-3">
                      <Link
                        href={`/room/${session.id}`}
                        className="rounded-full border border-blue-600 bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-blue-50"
                      >
                        📹 Join Class
                      </Link>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
