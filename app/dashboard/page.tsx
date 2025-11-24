'use client';

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";

type Session = {
  id: string;
  studentId: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: string;
  isPaid?: boolean;
  price?: string | number | null;
  review?:
    | {
        id: string;
        rating: number;
        comment?: string | null;
      }
    | null;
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

export default function DashboardPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchAuthSession = async () => {
      try {
        const response = await fetch("/api/auth/session");
        if (!response.ok) {
          setAuthError("You must be signed in to view your sessions.");
          setUserId("");
          return;
        }

        const data = await response.json().catch(() => null);
        const id =
          typeof data?.user?.id === "string" ? (data.user.id as string) : "";
        const role =
          typeof data?.user?.role === "string"
            ? (data.user.role as string)
            : null;

        if (!id) {
          setAuthError("Unable to determine the current user.");
          setUserId("");
        } else {
          setUserId(id);
          setAuthError(null);
        }

        setUserRole(role);
      } catch (err) {
        console.error("Failed to load auth session", err);
        setAuthError("Failed to load your account. Please refresh.");
        setUserRole(null);
        setUserId("");
      } finally {
        setAuthLoading(false);
      }
    };

    fetchAuthSession();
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

  const formatter = useMemo(() => {
    return new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }, []);

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "Invalid date";
    }
    return formatter.format(date);
  };

  const learningSessions = useMemo(() => {
    if (!userId) return [];
    return sessions.filter((session) => session.studentId === userId);
  }, [sessions, userId]);

  const teachingSessions = useMemo(() => {
    if (!userId) return [];
    return sessions.filter((session) => session.tutorId === userId);
  }, [sessions, userId]);

  const canLeaveReview = (session: Session) => {
    if (session.review) return false;
    const endTime = new Date(session.endTime).getTime();
    const now = Date.now();
    const hasEnded = endTime <= now;
    if (session.status === "COMPLETED") {
      return true;
    }
    return session.status === "CONFIRMED" && hasEnded;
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

  const renderActions = (session: Session, context: "learning" | "teaching") => {
    if (context === "learning") {
      const buttons: ReactNode[] = [];

      if (session.status === "CONFIRMED" && !session.isPaid) {
        const paymentLabel =
          typeof session.price === "number" || typeof session.price === "string"
            ? Number(session.price).toFixed(2)
            : null;
        buttons.push(
          <button
            key="pay"
            type="button"
            onClick={async () => {
              try {
                const response = await fetch("/api/payments/checkout", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sessionId: session.id }),
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok || typeof data?.url !== "string") {
                  throw new Error(
                    typeof data?.error === "string"
                      ? data.error
                      : "Unable to start payment.",
                  );
                }
                window.location.href = data.url;
              } catch (error) {
                alert(
                  error instanceof Error
                    ? error.message
                    : "Payment could not be initiated.",
                );
              }
            }}
            className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500"
          >
            {`Pay Now${paymentLabel ? ` ($${paymentLabel})` : ""}`}
          </button>,
        );
      }

      if (session.status !== "CANCELLED") {
        buttons.push(
          <button
            key="cancel"
            type="button"
            onClick={() => handleStatusUpdate(session.id, "CANCELLED")}
            disabled={actionLoading !== null}
            className="rounded-full bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel Session
          </button>,
        );
      }

      if (canLeaveReview(session)) {
        buttons.push(
          <Link
            key="review-link"
            href={`/sessions/${session.id}/review`}
            className="rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-500"
          >
            Leave Review
          </Link>,
        );
      } else if (session.review) {
        buttons.push(
          <span
            key="reviewed"
            className="rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-500"
          >
            Reviewed
          </span>,
        );
      }

      if (buttons.length > 0) {
        return <div className="mt-4 flex flex-wrap gap-3">{buttons}</div>;
      }
    }

    return null;
  };

  const renderSection = (
    title: string,
    data: Session[],
    context: "learning" | "teaching",
  ) => {
    if (data.length === 0) {
      return null;
    }

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-sm text-gray-500">
            {context === "learning"
              ? "Sessions where you're the student"
              : "Sessions you're teaching"}
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((session) => {
            const statusStyles =
              STATUS_STYLES[session.status] ?? STATUS_STYLES.PENDING;
            const startLabel = formatDate(session.startTime);
            const endLabel = formatDate(session.endTime);
            const courseTitle = session.course?.title ?? "Untitled Course";
            const partnerName =
              context === "teaching"
                ? session.student?.name ?? session.student?.email ?? "Student"
                : session.tutor?.name ?? session.tutor?.email ?? "Tutor";
            const joinButton =
              session.status === "CONFIRMED" ? (
                <Link
                  href={`/room/${session.id}`}
                  className="rounded-full border border-blue-600 bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-blue-50"
                >
                  📹 Join Class
                </Link>
              ) : null;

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
                      {courseTitle}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {context === "teaching" ? "Student" : "Tutor"}:{" "}
                      {partnerName}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles.bg} ${statusStyles.text}`}
                  >
                    {statusStyles.label}
                  </span>
                </div>
                <div className="mt-4 text-sm text-gray-600">
                  <p>Starts: {startLabel}</p>
                  <p className="text-xs text-gray-400">Ends: {endLabel}</p>
                </div>
                {renderActions(session, context)}
                {joinButton ? (
                  <div className="mt-4">{joinButton}</div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  const isTutor = userRole === "TUTOR";
  const renderContent = () => {
    if (authLoading) {
      return (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
          Loading your account...
        </div>
      );
    }

    if (!userId) {
      return (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-6 text-center text-sm text-yellow-800">
          {authError ?? "We couldn't find your account. Please sign in again."}
        </div>
      );
    }

    if (userRole && userRole !== "STUDENT" && userRole !== "TUTOR") {
      return (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
          Redirecting you to the admin console...
        </div>
      );
    }

    if (loading) {
      return (
        <div className="rounded-lg border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
          Loading your sessions...
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
          {error}
        </div>
      );
    }

    if (sessions.length === 0) {
      return (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-lg font-medium text-gray-700">
            You have no upcoming sessions.
          </p>
          <Link
            href="/search"
            className="rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white shadow hover:bg-[#111827]"
          >
            Book a Session
          </Link>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {isTutor ? (
          <section className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-blue-900">
                  Manage Your Weekly Availability
                </h2>
                <p className="text-sm text-blue-800">
                  Keep your schedule up to date so students can book you only when you&apos;re free.
                </p>
              </div>
              <Link
                href="/dashboard/schedule"
                className="rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-blue-700"
              >
                Edit Availability
              </Link>
            </div>
          </section>
        ) : null}
        {renderSection("Teaching", teachingSessions, "teaching")}
        {renderSection("Learning", learningSessions, "learning")}
        {teachingSessions.length === 0 && learningSessions.length === 0 ? (
          <p className="text-center text-sm text-gray-500">
            You have no sessions yet.
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-10 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold">My Dashboard</h1>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/search"
              className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#111827]"
            >
              Find a Tutor
            </Link>
            <Link
              href="/inbox"
              className="rounded-full border border-[var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-primary)] transition hover:bg-[var(--color-primary)]/10"
            >
              Open Inbox
            </Link>
            <Link
              href="/forum"
              className="rounded-full border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              Community Q&A
            </Link>
            {isTutor ? (
              <Link
                href="/dashboard/schedule"
                className="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                Manage Availability
              </Link>
            ) : null}
            <Link
              href="/settings"
              className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-300 hover:text-gray-900"
            >
              Account Settings
            </Link>
          </div>
        </div>
        <p className="text-sm text-gray-500">Upcoming Sessions</p>
        {renderContent()}
      </div>
    </div>
  );
}
