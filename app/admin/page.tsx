'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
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

export default function AdminDashboardPage() {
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
    const fetchAuthSession = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAuthError("You must be signed in to view this console.");
          setUserId("");
          setUserRole(null);
          return;
        }

        const data = await response.json().catch(() => null);
        const id =
          typeof data?.user?.id === "string" ? (data.user.id as string) : "";
        const role =
          typeof data?.user?.role === "string"
            ? (data.user.role as string)
            : null;

        setUserId(id);
        setUserRole(role);

        if (!id) {
          setAuthError("Unable to determine the current user.");
        } else {
          setAuthError(null);
        }
      } catch (err) {
        console.error("Failed to load auth session", err);
        setAuthError("Failed to load your account. Please refresh.");
        setUserId("");
        setUserRole(null);
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuthSession();
  }, []);

  useEffect(() => {
    const hydrateSessions = async () => {
      setLoading(true);
      try {
        const response = await fetch("/api/my/sessions");
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "Failed to load sessions.",
          );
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

    if (userId) {
      hydrateSessions();
    }
  }, [userId]);

  useEffect(() => {
    if (!authLoading && userRole === "STUDENT") {
      router.replace("/dashboard");
    }
  }, [authLoading, userRole, router]);

  const teachingSessions = useMemo(
    () => sessions.filter((session) => session.tutorId === userId),
    [sessions, userId],
  );

  const pendingCount = useMemo(
    () =>
      teachingSessions.filter((session) => session.status === "PENDING").length,
    [teachingSessions],
  );

  const upcomingCount = useMemo(() => {
    const now = Date.now();
    return teachingSessions.filter(
      (session) =>
        session.status !== "CANCELLED" &&
        new Date(session.startTime).getTime() >= now,
    ).length;
  }, [teachingSessions]);

  const totalSessions = teachingSessions.length;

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
        const data = await response
          .json()
          .catch(() => ({ error: "Failed to update session." }));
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
      <div className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 shadow-sm">
        Loading your tutor console...
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50 p-8 text-sm text-red-700 shadow-sm">
        {authError ?? "You must be signed in to view this page."}
      </div>
    );
  }

  if (userRole === "STUDENT") {
    return (
      <div className="space-y-4 rounded-2xl border border-yellow-200 bg-yellow-50 p-8 text-sm text-yellow-800 shadow-sm">
        This console is reserved for tutors. Redirecting you to the student
        dashboard...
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
          Dashboard
        </h1>
        <p className="mt-4 text-sm text-[var(--color-text)]">
          Review your upcoming sessions, respond to new requests, and keep
          students in the loop.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/settings"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:text-gray-900"
          >
            Edit Profile
          </Link>
          <Link
            href="/search"
            className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#111827]"
          >
            Explore Students
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Total Sessions
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {totalSessions}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Pending Responses
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-white p-5 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-gray-400">
            Upcoming this week
          </p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {upcomingCount}
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Teaching Schedule
            </h2>
            <p className="text-sm text-gray-500">
              Manage your upcoming peer tutoring sessions.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
            Loading sessions...
          </p>
        ) : error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700">
            {error}
          </p>
        ) : teachingSessions.length === 0 ? (
          <p className="rounded-lg border border-gray-100 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
            You don&apos;t have any teaching sessions yet.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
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
                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => handleStatusUpdate(session.id, "CANCELLED")}
                        disabled={actionLoading !== null}
                        className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Cancel Session
                      </button>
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
