'use client';

import Link from "next/link";
import { Suspense, type PropsWithChildren } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { addDays, addHours, format, startOfWeek } from "date-fns";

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

type AvailabilitySlot = {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

type SessionRecord = {
  id: string;
  tutorId: string;
  startTime: string;
  endTime: string;
  status: string;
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
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(
    null,
  );
  const [bookedSessions, setBookedSessions] = useState<SessionRecord[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{
    start: Date;
    end: Date;
    label: string;
    key: string;
  } | null>(null);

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

  useEffect(() => {
    if (!tutorId) return;

    const loadAvailability = async () => {
      setAvailabilityLoading(true);
      setAvailabilityError(null);
      try {
        const response = await fetch(`/api/my/availability?tutorId=${tutorId}`);
        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "Failed to load tutor availability.",
          );
        }
        const data = (await response.json()) as AvailabilitySlot[];
        setAvailability(data);
      } catch (error) {
        setAvailabilityError(
          error instanceof Error ? error.message : "Failed to load availability.",
        );
      } finally {
        setAvailabilityLoading(false);
      }
    };

    const loadSessions = async () => {
      setSessionsLoading(true);
      try {
        const response = await fetch("/api/sessions");
        if (!response.ok) {
          throw new Error("Failed to load sessions.");
        }
        const data = (await response.json()) as SessionRecord[];
        const relevant = data.filter(
          (session) =>
            session.tutorId === tutorId && session.status !== "CANCELLED",
        );
        setBookedSessions(relevant);
      } catch (error) {
        console.error("Failed to load booked sessions", error);
      } finally {
        setSessionsLoading(false);
      }
    };

    loadAvailability();
    loadSessions();
  }, [tutorId]);

  const bookedSet = useMemo(() => {
    return new Set(
      bookedSessions.map((session) =>
        new Date(session.startTime).toISOString(),
      ),
    );
  }, [bookedSessions]);

  const timeSlots = useMemo(() => {
    if (!tutorId || availability.length === 0) {
      return [];
    }

    const startDate = startOfWeek(new Date(), { weekStartsOn: 0 });
    const daysToShow = 14;
    const slots: {
      key: string;
      start: Date;
      end: Date;
      label: string;
      disabled: boolean;
    }[] = [];

    for (let dayOffset = 0; dayOffset < daysToShow; dayOffset += 1) {
      const currentDay = addDays(startDate, dayOffset);
      const weekday = currentDay.getDay();
      const dayAvailability = availability.filter(
        (slot) => slot.dayOfWeek === weekday,
      );

      dayAvailability.forEach((slot) => {
        const [startHour, startMinute] = slot.startTime.split(":").map(Number);
        const [endHour, endMinute] = slot.endTime.split(":").map(Number);
        if (
          Number.isNaN(startHour) ||
          Number.isNaN(startMinute) ||
          Number.isNaN(endHour) ||
          Number.isNaN(endMinute)
        ) {
          return;
        }

        const slotStart = new Date(currentDay);
        slotStart.setHours(startHour, startMinute, 0, 0);
        const slotEnd = new Date(currentDay);
        slotEnd.setHours(endHour, endMinute, 0, 0);

        let cursor = new Date(slotStart);
        while (cursor < slotEnd) {
          const hourEnd = addHours(cursor, 1);
          if (hourEnd > slotEnd) {
            break;
          }
          const key = cursor.toISOString();
          slots.push({
            key,
            start: new Date(cursor),
            end: new Date(hourEnd),
            label: format(cursor, "EEE MMM d HH:mm"),
            disabled: bookedSet.has(key),
          });
          cursor = hourEnd;
        }
      });
    }

    return slots;
  }, [availability, bookedSet, tutorId]);

  const slotsLoading = availabilityLoading || sessionsLoading;

  useEffect(() => {
    if (!selectedSlot && timeSlots.length > 0) {
      const firstAvailable = timeSlots.find((slot) => !slot.disabled);
      if (firstAvailable) {
        setSelectedSlot(firstAvailable);
      }
    }
  }, [timeSlots, selectedSlot]);

  const handleSlotSelect = (slotKey: string) => {
    const slot = timeSlots.find((item) => item.key === slotKey);
    if (slot && !slot.disabled) {
      setSelectedSlot(slot);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!tutorId || !courseId) {
      setSubmitError("Missing tutor or course information.");
      return;
    }

    if (!selectedSlot) {
      setSubmitError("Please select an available time slot.");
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
          startTime: selectedSlot.start.toISOString(),
          endTime: selectedSlot.end.toISOString(),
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
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Choose a Time
              </h2>
              <span className="text-xs text-gray-500">1-hour slots</span>
            </div>

            {availabilityError ? (
              <p className="text-sm text-red-600">{availabilityError}</p>
            ) : null}

            {slotsLoading ? (
              <p className="text-sm text-gray-600">Loading available slots...</p>
            ) : timeSlots.length === 0 ? (
              <p className="text-sm text-gray-500">
                This tutor has not published availability yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {timeSlots.map((slot) => (
                  <button
                    key={slot.key}
                    type="button"
                    disabled={slot.disabled}
                    onClick={() => handleSlotSelect(slot.key)}
                    className={`rounded-lg border px-3 py-2 text-sm transition ${
                      slot.disabled
                        ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400"
                        : selectedSlot?.key === slot.key
                          ? "border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                          : "border-gray-200 text-gray-700 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                    }`}
                  >
                    {slot.label}
                    {slot.disabled ? " (Booked)" : ""}
                  </button>
                ))}
              </div>
            )}

            {selectedSlot ? (
              <p className="text-sm text-gray-600">
                Selected:{" "}
                <span className="font-semibold text-gray-900">
                  {selectedSlot.label}
                </span>
              </p>
            ) : null}

            {submitError ? (
              <p className="text-sm text-red-600">{submitError}</p>
            ) : null}

            <form onSubmit={handleSubmit}>
              <button
                type="submit"
                disabled={
                  submitting || isLoadingDetails || slotsLoading || !selectedSlot
                }
                className="w-full rounded-full bg-[var(--color-primary)] px-4 py-3 text-base font-semibold text-white shadow-lg transition hover:bg-[#111827] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Booking..." : "Confirm Booking"}
              </button>
            </form>
          </div>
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
