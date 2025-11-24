'use client';

import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Author = {
  id: string;
  name: string | null;
  avatarUrl?: string | null;
};

type Answer = {
  id: string;
  content: string;
  createdAt: string;
  author: Author | null;
};

type QuestionDetail = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  student: Author | null;
  course: {
    id: string;
    code: string;
    title: string;
  } | null;
  answers: Answer[];
};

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

function formatRelativeTime(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  let duration = (parsed.getTime() - Date.now()) / 1000;
  for (const division of RELATIVE_TIME_DIVISIONS) {
    if (Math.abs(duration) < division.amount) {
      return RELATIVE_TIME_FORMATTER.format(
        Math.round(duration),
        division.unit,
      );
    }
    duration /= division.amount;
  }
  return "";
}

const getInitials = (name?: string | null) => {
  if (!name) {
    return "U";
  }
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("") || "U";
};

export default function ForumQuestionPage() {
  const params = useParams<{ id?: string }>();
  const questionId =
    typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params?.id[0] : "";
  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answerContent, setAnswerContent] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadQuestion = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/forum/questions/${questionId}`);
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(
            typeof data?.error === "string"
              ? data.error
              : "Failed to load question.",
          );
        }

        if (!isMounted) return;
        setQuestion(data as QuestionDetail);
        setAnswers(Array.isArray(data?.answers) ? data.answers : []);
        setError(null);
      } catch (err) {
        if (!isMounted) return;
        setQuestion(null);
        setAnswers([]);
        setError(err instanceof Error ? err.message : "Unexpected error.");
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (questionId) {
      loadQuestion();
    } else {
      setLoading(false);
      setQuestion(null);
      setError("Missing question id.");
    }

    return () => {
      isMounted = false;
    };
  }, [questionId]);

  const courseLabel = useMemo(() => {
    if (!question?.course) {
      return "Course discussion";
    }
    return `${question.course.code} · ${question.course.title}`;
  }, [question]);

  const handleSubmitAnswer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!questionId) {
      setSubmitError("Question id missing.");
      return;
    }

    if (!answerContent.trim()) {
      setSubmitError("Please share your answer before submitting.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const response = await fetch(`/api/forum/questions/${questionId}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: answerContent.trim() }),
      });

      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          typeof result?.error === "string"
            ? result.error
            : "Unable to post your answer.",
        );
      }

      const createdAnswer = result as Answer;
      setAnswers((prev) => [...prev, createdAnswer]);
      setAnswerContent("");
      setSubmitSuccess("Thanks! Your answer was shared.");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center gap-3 text-sm text-slate-500">
          <Link
            href="/forum"
            className="rounded-full border border-slate-200 px-3 py-1 transition hover:border-slate-300 hover:text-slate-900"
          >
            ← Back to forum
          </Link>
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-100 bg-white p-8 text-sm text-slate-500 shadow-sm">
            Loading question…
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-100 bg-white p-8 text-sm text-rose-600 shadow-sm">
            {error}
          </div>
        ) : question ? (
          <div className="space-y-8">
            <article className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
                  {question.course?.code ?? "Course"}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  {formatRelativeTime(question.createdAt) || "Just now"}
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-semibold text-slate-900">
                {question.title}
              </h1>
              <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-slate-700">
                {question.content}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-sm text-slate-600">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                    {getInitials(question.student?.name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {question.student?.name ?? "Student"}
                    </p>
                    <p className="text-xs text-slate-500">{courseLabel}</p>
                  </div>
                </div>
              </div>
            </article>

            <section className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-slate-900">Answers</h2>
                <span className="text-sm text-slate-500">
                  {answers.length} {answers.length === 1 ? "Response" : "Responses"}
                </span>
              </div>
              {answers.length === 0 ? (
                <p className="mt-6 rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">
                  No answers yet. Be the first to help this student out.
                </p>
              ) : (
                <div className="mt-6 space-y-6">
                  {answers.map((answer) => (
                    <article
                      key={answer.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-5"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-600">
                          {getInitials(answer.author?.name)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {answer.author?.name ?? "Tutor"}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatRelativeTime(answer.createdAt) || "Just now"}
                          </p>
                        </div>
                      </div>
                      <p className="mt-4 whitespace-pre-line text-sm text-slate-700">
                        {answer.content}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-3xl border border-slate-100 bg-white p-8 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">Your Answer</h2>
              <p className="mt-1 text-sm text-slate-500">
                Share how you would approach this topic, including references to course materials or study tips.
              </p>
              <form className="mt-6 space-y-4" onSubmit={handleSubmitAnswer}>
                <textarea
                  value={answerContent}
                  onChange={(event) => setAnswerContent(event.target.value)}
                  rows={6}
                  placeholder="Write your answer here..."
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
                {submitError ? (
                  <p className="text-sm font-medium text-rose-600">{submitError}</p>
                ) : null}
                {submitSuccess ? (
                  <p className="text-sm font-medium text-emerald-600">{submitSuccess}</p>
                ) : null}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
                >
                  {isSubmitting ? "Submitting..." : "Submit Answer"}
                </button>
              </form>
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}
