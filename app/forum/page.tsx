'use client';

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type CourseOption = {
  id: string;
  code: string;
  title: string;
};

type QuestionWithRelations = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  student: {
    id: string;
    name: string | null;
  } | null;
  course: {
    id: string;
    code: string;
    title: string;
  } | null;
  _count?: {
    answers: number;
  };
};

const PREVIEW_LIMIT = 100;

const RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

const RELATIVE_TIME_DIVISIONS: {
  amount: number;
  unit: Intl.RelativeTimeFormatUnit;
}[] = [
  { amount: 60, unit: "second" },
  { amount: 60, unit: "minute" },
  { amount: 24, unit: "hour" },
  { amount: 7, unit: "day" },
  { amount: 4.34524, unit: "week" },
  { amount: 12, unit: "month" },
  { amount: Number.POSITIVE_INFINITY, unit: "year" },
];

function formatRelativeTime(dateString: string) {
  const parsedDate = new Date(dateString);
  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  let durationInSeconds = (parsedDate.getTime() - Date.now()) / 1000;

  for (const division of RELATIVE_TIME_DIVISIONS) {
    if (Math.abs(durationInSeconds) < division.amount) {
      return RELATIVE_TIME_FORMATTER.format(
        Math.round(durationInSeconds),
        division.unit,
      );
    }
    durationInSeconds /= division.amount;
  }

  return "";
}

function getPreview(content: string) {
  if (!content) {
    return "";
  }

  if (content.length <= PREVIEW_LIMIT) {
    return content;
  }

  return `${content.slice(0, PREVIEW_LIMIT).trimEnd()}…`;
}

export default function ForumPage() {
  const [questions, setQuestions] = useState<QuestionWithRelations[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState("");
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [isLoadingCourses, setIsLoadingCourses] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [courseId, setCourseId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchQuestions = useCallback(async (courseFilter?: string) => {
    setIsLoadingQuestions(true);
    setQuestionsError(null);

    try {
      const query = courseFilter ? `?courseId=${encodeURIComponent(courseFilter)}` : "";
      const response = await fetch(`/api/forum/questions${query}`);

      if (!response.ok) {
        throw new Error("Failed to load questions");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Unexpected response received");
      }

      setQuestions(data as QuestionWithRelations[]);
    } catch (error) {
      console.error("Failed to fetch questions", error);
      setQuestions([]);
      setQuestionsError("Unable to load questions right now. Please try again.");
    } finally {
      setIsLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    let shouldUpdate = true;

    const loadCourses = async () => {
      setIsLoadingCourses(true);
      try {
        const response = await fetch("/api/courses");
        if (!response.ok) {
          throw new Error("Failed to load courses");
        }

        const data = (await response.json()) as CourseOption[];
        if (shouldUpdate && Array.isArray(data)) {
          setCourses(
            data.map((course) => ({
              id: course.id,
              code: course.code,
              title: course.title,
            })),
          );
        }
      } catch (error) {
        console.error("Failed to fetch courses", error);
        if (shouldUpdate) {
          setCourses([]);
        }
      } finally {
        if (shouldUpdate) {
          setIsLoadingCourses(false);
        }
      }
    };

    loadCourses();

    return () => {
      shouldUpdate = false;
    };
  }, []);

  useEffect(() => {
    fetchQuestions(selectedCourseFilter || undefined);
  }, [fetchQuestions, selectedCourseFilter]);

  const handleQuestionSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!title.trim() || !content.trim() || !courseId) {
      setFormError("Please complete all fields before submitting.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/forum/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          courseId,
        }),
      });

      if (!response.ok) {
        const errorResult = await response.json().catch(() => null);
        const message =
          typeof errorResult?.error === "string"
            ? errorResult.error
            : "Unable to post your question right now.";
        throw new Error(message);
      }

      setFormSuccess("Your question was posted!");
      setTitle("");
      setContent("");
      setCourseId("");
      setIsFormOpen(false);
      await fetchQuestions(selectedCourseFilter || undefined);
    } catch (error) {
      console.error("Failed to create question", error);
      setFormError(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-indigo-500">
                Community
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Community Q&A</h1>
              <p className="mt-2 text-sm text-slate-500">
                Ask peers about a specific course, swap strategies, and keep the conversation going.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:w-60">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Filter feed
              </label>
              <select
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                value={selectedCourseFilter}
                onChange={(event) => setSelectedCourseFilter(event.target.value)}
              >
                <option value="">All courses</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} · {course.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="rounded-2xl bg-indigo-600 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-500"
                onClick={() => {
                  setFormError(null);
                  setFormSuccess(null);
                  setIsFormOpen((prev) => !prev);
                }}
              >
                Ask a Question
              </button>
            </div>
          </div>
        </header>

        {isFormOpen && (
          <section className="mb-10 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Quick ask</h2>
            <p className="mt-1 text-sm text-slate-500">
              Share what you&apos;re stuck on. The more context, the better the answers.
            </p>
            <form className="mt-6 space-y-5" onSubmit={handleQuestionSubmit}>
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="question-title">
                  Title
                </label>
                <input
                  id="question-title"
                  type="text"
                  placeholder="e.g. How do I interpret Nash equilibrium for ECON203?"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="question-course">
                  Course
                </label>
                <select
                  id="question-course"
                  value={courseId}
                  onChange={(event) => setCourseId(event.target.value)}
                  disabled={isLoadingCourses}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                >
                  <option value="">
                    {isLoadingCourses ? "Loading courses..." : "Select a course"}
                  </option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} · {course.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700" htmlFor="question-content">
                  Details
                </label>
                <textarea
                  id="question-content"
                  placeholder="Describe where you're blocked or the concept you want clarity on."
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={6}
                  className="mt-2 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
              {formError && (
                <p className="text-sm font-medium text-rose-600">{formError}</p>
              )}
              {formSuccess && (
                <p className="text-sm font-medium text-emerald-600">{formSuccess}</p>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300 sm:flex-none"
                >
                  {isSubmitting ? "Posting..." : "Share Question"}
                </button>
                <button
                  type="button"
                  className="rounded-2xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  onClick={() => {
                    setIsFormOpen(false);
                    setFormError(null);
                    setFormSuccess(null);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="space-y-4">
          {isLoadingQuestions && (
            <div className="rounded-3xl border border-slate-100 bg-white p-6 text-sm text-slate-500 shadow-sm">
              Loading questions…
            </div>
          )}

          {questionsError && !isLoadingQuestions && (
            <div className="rounded-3xl border border-rose-100 bg-white p-6 text-sm text-rose-600 shadow-sm">
              {questionsError}
            </div>
          )}

          {!isLoadingQuestions && !questionsError && questions.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              No questions yet. Be the first to kick off the discussion for your course.
            </div>
          )}

          {questions.map((question) => (
            <article
              key={question.id}
              className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                      {question.course?.code ?? "Course"}
                    </span>
                    <span className="text-xs font-medium text-slate-400">
                      {formatRelativeTime(question.createdAt) || "Just now"}
                    </span>
                  </div>
                  <Link
                    href={`/forum/${question.id}`}
                    className="mt-3 inline-block text-lg font-semibold text-slate-900 transition hover:text-indigo-600"
                  >
                    {question.title}
                  </Link>
                  <p className="mt-2 text-sm text-slate-600">
                    {getPreview(question.content)}
                  </p>
                  <p className="mt-4 text-xs font-medium uppercase tracking-wide text-slate-500">
                    Asked by {question.student?.name ?? "a fellow student"} ·{" "}
                    {question.course?.title ?? "Course discussion"}
                  </p>
                </div>
                <Link
                  href={`/forum/${question.id}`}
                  className="self-start rounded-2xl border border-slate-200 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 transition hover:border-indigo-200 hover:text-indigo-600"
                >
                  {(() => {
                    const answersCount = question._count?.answers ?? 0;
                    return `${answersCount} ${answersCount === 1 ? "Answer" : "Answers"}`;
                  })()}
                </Link>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
