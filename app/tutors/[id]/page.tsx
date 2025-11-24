'use client';

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";

import AuthGateModal from "@/components/auth/AuthGateModal";

type TutorProfile = {
  id: string;
  name: string | null;
  bio: string | null;
  hourlyRate: string | number | null;
  avatarUrl: string | null;
  isVerified?: boolean;
  university: {
    id: string;
    name: string;
  } | null;
  teachableCourses: Array<{
    id: string;
    title: string;
    code: string;
  }>;
  reviewsReceived: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    student: {
      id: string;
      name: string | null;
    } | null;
  }>;
};

export default function TutorProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const tutorId = typeof params?.id === "string" ? params.id : "";
  const [profile, setProfile] = useState<TutorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isGateOpen, setIsGateOpen] = useState(false);

  useEffect(() => {
    if (!tutorId) {
      setError("Invalid tutor id.");
      setLoading(false);
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/public/tutors/${tutorId}`);
        if (!response.ok) {
          if (response.status === 404) {
            setError("Tutor not found.");
            setLoading(false);
            return;
          }
          const data = await response.json().catch(() => ({}));
          throw new Error(
            typeof data?.error === "string" ? data.error : "Failed to load tutor.",
          );
        }

        const data = (await response.json()) as TutorProfile;
        setProfile(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [tutorId]);

  const averageRating = useMemo(() => {
    if (!profile?.reviewsReceived?.length) return null;
    const sum = profile.reviewsReceived.reduce(
      (acc, review) => acc + review.rating,
      0,
    );
    return sum / profile.reviewsReceived.length;
  }, [profile?.reviewsReceived]);

  const formatReviewerName = (name?: string | null) => {
    if (!name) return "Anonymous Student";
    const parts = name.trim().split(" ").filter(Boolean);
    if (parts.length === 0) return "Anonymous Student";
    if (parts.length === 1) return parts[0];
    return `${parts[0]} ${parts[1][0]?.toUpperCase() ?? ""}.`;
  };

  const formatReviewDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const isLoggedIn = status === "authenticated" && Boolean(session?.user?.id);
  const getBookHref = (id: string) => `/book?tutorId=${id}`;

  const handleBookClick = (id: string) => {
    const bookHref = getBookHref(id);
    if (isLoggedIn) {
      router.push(bookHref);
      return;
    }
    setIsGateOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-4xl rounded-2xl border border-gray-200 bg-white p-8 shadow">
          Loading tutor profile...
        </div>
      </div>
    );
  }

  if (!profile || error) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
        <div className="mx-auto max-w-2xl rounded-2xl border border-red-200 bg-red-50 p-8 text-red-700 shadow">
          {error ?? "Tutor not found."}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const hourlyRateLabel =
    profile.hourlyRate !== null && profile.hourlyRate !== undefined
      ? `$${Number(profile.hourlyRate).toFixed(2)}/hr`
      : "Rate not listed";

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold text-gray-900">
                  {profile.name ?? "Tutor"}
                </h1>
                {profile.isVerified ? (
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-semibold text-blue-700">
                    Verified
                  </span>
                ) : null}
                {averageRating ? (
                  <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-800">
                    ⭐ {averageRating.toFixed(1)}
                  </span>
                ) : null}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                {profile.university ? (
                  <span className="rounded-full bg-purple-100 px-3 py-1 text-purple-700">
                    {profile.university.name}
                  </span>
                ) : null}
                <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
                  {hourlyRateLabel}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleBookClick(profile.id)}
                className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#111827]"
              >
                Book a Session
              </button>
              <Link
                href={`/inbox?newConversationWith=${profile.id}`}
                className="rounded-full border border-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
              >
                Message Tutor
              </Link>
            </div>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            Verified peer tutor specializing in your campus courses.
          </p>
        </section>

        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">About Me</h2>
          <p className="mt-4 whitespace-pre-wrap text-sm text-gray-600">
            {profile.bio && profile.bio.trim().length > 0
              ? profile.bio
              : "This tutor hasn't written a bio yet."}
          </p>
        </section>

        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Courses</h2>
            <button
              type="button"
              onClick={() => handleBookClick(profile.id)}
              className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
            >
              Reserve a session →
            </button>
          </div>
          {profile.teachableCourses.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              This tutor has not listed any courses yet.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {profile.teachableCourses.map((course) => (
                <div
                  key={course.id}
                  className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
                >
                  <p className="text-xs uppercase tracking-wide text-gray-400">
                    {course.code}
                  </p>
                  <p className="text-base font-semibold text-gray-900">
                    {course.title}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Reviews</h2>
            {averageRating ? (
              <span className="text-sm font-semibold text-gray-600">
                Average ⭐ {averageRating.toFixed(1)} (
                {profile.reviewsReceived.length} reviews)
              </span>
            ) : (
              <span className="text-sm text-gray-500">
                No reviews yet. Be the first!
              </span>
            )}
          </div>
          {profile.reviewsReceived.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              Once students start leaving reviews for {profile.name ?? "this tutor"}
              , they will show up here.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {profile.reviewsReceived.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-gray-100 bg-gray-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-base font-semibold text-gray-900">
                      ⭐ {review.rating}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatReviewDate(review.createdAt)}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                    {review.comment?.trim()
                      ? review.comment
                      : "No written comment provided."}
                  </p>
                  <p className="mt-2 text-xs font-medium text-gray-500">
                    {formatReviewerName(review.student?.name)} (student)
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className="sticky bottom-6 ml-auto flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleBookClick(profile.id)}
            className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#111827]"
          >
            Book a Session
          </button>
          <Link
            href={`/inbox?newConversationWith=${profile.id}`}
            className="rounded-full border border-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
          >
            Message Tutor
          </Link>
        </div>
      </div>
      <AuthGateModal
        isOpen={isGateOpen}
        onClose={() => setIsGateOpen(false)}
        tutorName={profile.name ?? "this tutor"}
        callbackUrl={getBookHref(profile.id)}
      />
    </div>
  );
}
