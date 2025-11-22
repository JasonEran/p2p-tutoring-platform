'use client';

import Link from "next/link";
import { Suspense, type PropsWithChildren } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

type TutorInfo = {
  id: string;
  name: string | null;
  email: string | null;
};

type CourseInfo = {
  id: string;
  title: string;
  code: string;
};

function BookPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [initialTutorId, setInitialTutorId] = useState("");
  const [initialCourseId, setInitialCourseId] = useState("");

  useEffect(() => {
    const tutorValue = searchParams?.get("tutorId") ?? "";
    const courseValue = searchParams?.get("courseId") ?? "";
    setInitialTutorId(tutorValue);
    setInitialCourseId(courseValue);
  }, [searchParams]);

  const tutorId = initialTutorId;
  const courseId = initialCourseId;

  const [tutor, setTutor] = useState<TutorInfo | null>(null);
  const [course, setCourse] = useState<CourseInfo | null>(null);
  const [tutorLoading, setTutorLoading] = useState(false);
  const [courseLoading, setCourseLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!tutorId) {
      setTutor(null);
      return;
    }

    let active = true;
    const loadTutor = async () => {
      try {
        setTutorLoading(true);
        const response = await fetch(`/api/users/${tutorId}`);
        if (!response.ok) {
          throw new Error("Tutor not found");
        }
        const data = (await response.json()) as TutorInfo;
        if (active) {
          setTutor(data);
        }
      } catch (error) {
        if (active) {
          setTutor(null);
          setFetchError(
            (error as Error)?.message ?? "Failed to load tutor details.",
          );
        }
      } finally {
        if (active) {
          setTutorLoading(false);
        }
      }
    };

    loadTutor();
    return () => {
      active = false;
    };
  }, [tutorId]);

  useEffect(() => {
    if (!courseId) {
      setCourse(null);
      return;
    }

    let active = true;
    const loadCourse = async () => {
      try {
        setCourseLoading(true);
        const response = await fetch("/api/courses");
        if (!response.ok) {
          throw new Error("Failed to load courses");
        }
        const data = (await response.json()) as CourseInfo[];
        const match = data.find((item) => item.id === courseId) ?? null;
        if (!match) {
          throw new Error("Course not found");
        }
        if (active) {
          setCourse(match);
        }
      } catch (error) {
        if (active) {
          setCourse(null);
          setFetchError(
            (error as Error)?.message ?? "Failed to load course details.",
          );
        }
      } finally {
        if (active) {
          setCourseLoading(false);
        }
      }
    };

    loadCourse();
    return () => {
      active = false;
    };
  }, [courseId]);

  const missingParams = !tutorId || !courseId;

  const isLoadingDetails = tutorLoading || courseLoading;

  const tutorDisplay = useMemo(() => {
    if (tutorLoading) return "Loading tutor...";
    if (tutor) return tutor.name ?? tutor.email ?? tutor.id;
    return tutorId || "Unknown tutor";
  }, [tutor, tutorId, tutorLoading]);

  const courseDisplay = useMemo(() => {
    if (courseLoading) return "Loading course...";
    if (course) return course.title;
    return courseId || "Unknown course";
  }, [course, courseId, courseLoading]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!tutorId || !courseId) {
      setSubmitError("Missing tutor or course information.");
      return;
    }

    if (!startTime || !endTime) {
      setSubmitError("Please choose both start and end times.");
      return;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);
    if (end <= start) {
      setSubmitError("End time must be after the start time.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/my/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tutorId,
          courseId,
          startTime,
          endTime,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Failed to complete booking.",
        );
      }

      alert("Your session has been booked!");
      router.push("/dashboard");
    } catch (error) {
      setSubmitError(
        (error as Error)?.message ?? "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (missingParams) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-6 py-16 text-[var(--color-text)]">
        <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-gray-300 bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold">Booking Details Missing</h1>
          <p className="mt-3 text-sm text-gray-500">
            We need both a tutor and a course to schedule a session.
          </p>
          <Link
            href="/search"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#111827]"
          >
            Go Back to Search
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-12 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-semibold">Complete Your Booking</h1>
          <Link
            href="/dashboard"
            className="rounded-full border border-gray-200 px-4 py-2 text-sm text-gray-600 transition hover:bg-gray-50"
          >
            Back to Dashboard
          </Link>
        </div>

        {fetchError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {fetchError}
          </div>
        ) : null}

        <section className="grid gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Tutor
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {tutorDisplay}
            </p>
            <p className="text-sm text-gray-500">
              {tutor?.email ?? "We will confirm contact details via email."}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-gray-400">
              Course
            </p>
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {courseDisplay}
            </p>
            <p className="text-sm text-gray-500">
              {course?.code ?? "Course code will appear here."}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="startTime"
                className="block text-sm font-medium text-gray-700"
              >
                Start Time
              </label>
              <input
                id="startTime"
                type="datetime-local"
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                required
                disabled={isLoadingDetails || submitting}
              />
            </div>
            <div>
              <label
                htmlFor="endTime"
                className="block text-sm font-medium text-gray-700"
              >
                End Time
              </label>
              <input
                id="endTime"
                type="datetime-local"
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-gray-900 focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                required
                disabled={isLoadingDetails || submitting}
              />
            </div>

            {submitError ? (
              <p className="text-sm text-red-600">{submitError}</p>
            ) : null}

            <button
              type="submit"
              disabled={submitting || isLoadingDetails}
              className="w-full rounded-full bg-[var(--color-primary)] px-4 py-3 text-base font-semibold text-white shadow-lg transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Booking..." : "Confirm Booking"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default function BookPage(props: PropsWithChildren) {
  return (
    <Suspense fallback={<div className="p-6">Loading booking form...</div>}>
      <BookPageInner {...props} />
    </Suspense>
  );
}
