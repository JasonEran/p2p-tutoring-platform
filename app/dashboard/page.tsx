'use client';

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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

type PromoFormState = {
  code: string;
  percent?: number;
  status?: "idle" | "loading" | "applied" | "error";
  message?: string;
};

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; label: string }
> = {
  PENDING: { bg: "bg-yellow-100", text: "text-yellow-800", label: "Pending" },
  CONFIRMED: { bg: "bg-green-100", text: "text-green-800", label: "Confirmed" },
  COMPLETED: { bg: "bg-blue-100", text: "text-blue-800", label: "Completed" },
  CANCELLED: { bg: "bg-red-100", text: "text-red-800", label: "Cancelled" },
};

export default function DashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [userId, setUserId] = useState("");
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [promoStates, setPromoStates] = useState<
    Record<string, PromoFormState>
  >({});
  const [activeTab, setActiveTab] = useState<"learning" | "teaching">(
    "learning",
  );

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

  useEffect(() => {
    if (authLoading) return;
    const tabParam = searchParams.get("tab");
    if (tabParam === "teaching" && userRole === "TUTOR") {
      setActiveTab("teaching");
      return;
    }
    if (tabParam === "learning") {
      setActiveTab("learning");
      return;
    }
    const fallback = userRole === "TUTOR" ? "teaching" : "learning";
    setActiveTab(fallback);
    router.replace(`?tab=${fallback}`, { scroll: false });
  }, [authLoading, userRole, searchParams, router]);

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

  const updatePromoState = useCallback(
    (sessionId: string, partial: Partial<PromoFormState>) => {
      setPromoStates((prev) => {
        const existing = prev[sessionId] ?? { code: "" };
        return {
          ...prev,
          [sessionId]: { ...existing, ...partial },
        };
      });
    },
    [],
  );

  const handlePromoInputChange = useCallback(
    (sessionId: string, value: string) => {
      const normalized = value.toUpperCase();
      updatePromoState(sessionId, {
        code: normalized,
        status: "idle",
        message: undefined,
        percent: undefined,
      });
    },
    [updatePromoState],
  );

  const handlePromoApply = useCallback(
    async (sessionId: string) => {
      const code = promoStates[sessionId]?.code?.trim() ?? "";
      if (!code) {
        updatePromoState(sessionId, {
          status: "error",
          message: "Enter a promo code first.",
        });
        return;
      }

      updatePromoState(sessionId, { status: "loading", message: undefined });

      try {
        const response = await fetch("/api/promos/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code }),
        });

        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.valid) {
          const errorMessage =
            typeof result?.error === "string"
              ? result.error
              : "Promo code is invalid.";
          updatePromoState(sessionId, {
            status: "error",
            message: errorMessage,
            percent: undefined,
          });
          return;
        }

        const percentNumber = Number(result.percent);
        const safePercent = Number.isFinite(percentNumber)
          ? percentNumber
          : 0;

        updatePromoState(sessionId, {
          status: "applied",
          message: `Discount Applied: -${safePercent}%`,
          percent: safePercent,
        });
      } catch (error) {
        console.error("Failed to apply promo", error);
        updatePromoState(sessionId, {
          status: "error",
          message: "Unable to validate promo code right now.",
          percent: undefined,
        });
      }
    },
    [promoStates, updatePromoState],
  );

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
        const promoState = promoStates[session.id] ?? { code: "" };
        const basePriceValue =
          typeof session.price === "number"
            ? session.price
            : typeof session.price === "string" && session.price
              ? Number(session.price)
              : null;
        const discountPercent =
          promoState.status === "applied" && typeof promoState.percent === "number"
            ? Math.min(Math.max(promoState.percent, 0), 100)
            : null;
        const discountedPriceValue =
          basePriceValue !== null && discountPercent !== null
            ? Math.max(basePriceValue * (1 - discountPercent / 100), 0)
            : basePriceValue;
        const basePriceLabel =
          basePriceValue !== null ? `$${basePriceValue.toFixed(2)}` : null;
        const discountedPriceLabel =
          discountedPriceValue !== null && discountPercent !== null
            ? `$${discountedPriceValue.toFixed(2)}`
            : null;
        const payNowLabel = discountedPriceLabel
          ? `Pay Now (${basePriceLabel} -> ${discountedPriceLabel})`
          : `Pay Now${basePriceLabel ? ` (${basePriceLabel})` : ""}`;

        buttons.push(
          <div
            key="promo"
            className="w-full rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Promo Code
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={promoState.code}
                onChange={(event) =>
                  handlePromoInputChange(session.id, event.target.value)
                }
                placeholder="SAVE10"
                className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              <button
                type="button"
                onClick={() => handlePromoApply(session.id)}
                disabled={promoState.status === "loading"}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
              >
                {promoState.status === "loading" ? "Applying..." : "Apply"}
              </button>
            </div>
            {basePriceLabel ? (
              <p className="mt-2 text-xs text-gray-500">
                {discountedPriceLabel
                  ? `Subtotal: ${basePriceLabel} -> ${discountedPriceLabel}`
                  : `Subtotal: ${basePriceLabel}`}
              </p>
            ) : null}
            {promoState.message ? (
              <p
                className={`mt-2 text-xs font-semibold ${
                  promoState.status === "applied"
                    ? "text-green-600"
                    : "text-rose-600"
                }`}
              >
                {promoState.message}
              </p>
            ) : null}
          </div>,
        );

        buttons.push(
          <button
            key="pay"
            type="button"
            onClick={async () => {
              try {
                const appliedPromoCode =
                  promoState.status === "applied" && promoState.code.trim()
                    ? promoState.code.trim()
                    : undefined;
                const payload: {
                  sessionId: string;
                  promoCode?: string;
                } = { sessionId: session.id };
                if (appliedPromoCode) {
                  payload.promoCode = appliedPromoCode;
                }
                const response = await fetch("/api/payments/checkout", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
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
            {payNowLabel}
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

  const renderSessionCards = (
    data: Session[],
    context: "learning" | "teaching",
  ) => {
    if (data.length === 0) {
      return null;
    }

    return (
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
            </article>
          );
        })}
      </div>
    );
  };

  const isTutor = userRole === "TUTOR";

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-10 text-[var(--color-text)]">
        <div className="mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
          Loading your account...
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-10 text-[var(--color-text)]">
        <div className="mx-auto max-w-5xl rounded-2xl border border-yellow-200 bg-yellow-50 p-6 text-center text-sm text-yellow-800">
          {authError ?? "We couldn't find your account. Please sign in again."}
        </div>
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

  const handleTabClick = (tab: "learning" | "teaching") => {
    if (tab === "teaching" && !isTutor) {
      return;
    }
    setActiveTab(tab);
    router.replace(`?tab=${tab}`, { scroll: false });
  };

  const renderLearningTab = () => (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Upcoming Sessions
          </h2>
          <Link
            href="/search"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:border-gray-300 hover:text-gray-900"
          >
            Find a Tutor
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
          renderSessionCards(learningUpcoming, "learning")
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Review History
          </h2>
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
                    ⭐ {session.review?.rating.toFixed(1)}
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

  const renderTeachingTab = () => (
    <div className="space-y-8">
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
            Update Availability
          </Link>
        </div>
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            Upcoming Classes
          </h2>
          <span className="text-sm text-gray-500">
            Sessions where you are the tutor
          </span>
        </div>
        {loading ? (
          <p className="mt-4 text-sm text-gray-500">Loading sessions...</p>
        ) : error ? (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        ) : teachingUpcoming.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-sm text-gray-500">
            No upcoming classes. Share your profile to get booked!
          </div>
        ) : (
          renderSessionCards(teachingUpcoming, "teaching")
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Requests</h2>
          <span className="text-sm text-gray-500">
            Pending sessions waiting for approval
          </span>
        </div>
        {teachingRequests.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            No pending requests right now.
          </p>
        ) : (
          renderSessionCards(teachingRequests, "teaching")
        )}
      </section>
    </div>
  );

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
          </div>
        </div>

        <div className="rounded-full border border-gray-200 bg-white p-2 text-sm font-semibold text-gray-600 shadow-sm">
          <div className="grid grid-cols-2 rounded-full bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => handleTabClick("learning")}
              className={`rounded-full px-4 py-2 transition ${
                activeTab === "learning"
                  ? "bg-white text-gray-900 shadow"
                  : "text-gray-500"
              }`}
            >
              My Learning
            </button>
            {isTutor ? (
              <button
                type="button"
                onClick={() => handleTabClick("teaching")}
                className={`rounded-full px-4 py-2 transition ${
                  activeTab === "teaching"
                    ? "bg-white text-gray-900 shadow"
                    : "text-gray-500"
                }`}
              >
                My Teaching
              </button>
            ) : (
              <span className="rounded-full px-4 py-2 text-center text-gray-400">
                My Teaching (Tutors only)
              </span>
            )}
          </div>
        </div>

        {loading && sessions.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
            Loading your sessions...
          </div>
        ) : activeTab === "learning" ? (
          renderLearningTab()
        ) : (
          renderTeachingTab()
        )}
      </div>
    </div>
  );
}
