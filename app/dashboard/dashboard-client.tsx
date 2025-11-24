'use client';

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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

export default function DashboardClient() {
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
