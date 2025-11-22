'use client';

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams?.get("session_id") ?? "";
  const [copyLabel, setCopyLabel] = useState("Copy session ID");

  useEffect(() => {
    if (!sessionId) {
      const timeout = setTimeout(() => {
        router.replace("/dashboard");
      }, 3500);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [sessionId, router]);

  const handleCopy = async () => {
    if (!sessionId) return;
    try {
      await navigator.clipboard.writeText(sessionId);
      setCopyLabel("Copied!");
      setTimeout(() => setCopyLabel("Copy session ID"), 2000);
    } catch {
      setCopyLabel("Unable to copy");
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] px-6 py-16 text-[var(--color-text)]">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 rounded-3xl border border-gray-200 bg-white p-10 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
            ✓
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-gray-400">
              Payment Complete
            </p>
            <h1 className="text-3xl font-semibold text-gray-900">
              Thank you for your payment
            </h1>
          </div>
        </div>

        <p className="text-sm text-gray-600">
          We&apos;ve received your tutoring session payment. A confirmation email
          with the receipt and session details has been sent to your inbox. You
          can monitor the session status from your dashboard at any time.
        </p>

        {sessionId ? (
          <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-gray-700">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Stripe Checkout ID
            </p>
            <p className="mt-1 break-all font-mono text-base text-gray-900">
              {sessionId}
            </p>
            <button
              type="button"
              onClick={handleCopy}
              className="mt-3 text-sm font-semibold text-[var(--color-primary)] hover:underline"
            >
              {copyLabel}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
            We couldn&apos;t detect a valid payment reference. You&apos;ll be
            redirected to your dashboard automatically.
          </div>
        )}

        <div className="space-y-3 text-sm text-gray-600">
          <p className="font-semibold text-gray-900">What happens next?</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              The session status will update to <strong>Paid</strong> once we
              finalize the transaction on our end.
            </li>
            <li>
              You can reschedule or manage the session from{" "}
              <Link href="/dashboard" className="text-[var(--color-primary)]">
                your dashboard
              </Link>
              .
            </li>
            <li>
              Need help? Reach us anytime at{" "}
              <a
                href="mailto:support@p2ptutors.example"
                className="text-[var(--color-primary)]"
              >
                support@p2ptutors.example
              </a>
              .
            </li>
          </ul>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#111827]"
          >
            Return to Dashboard
          </Link>
          <Link
            href="/inbox"
            className="rounded-full border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Message Your Tutor
          </Link>
        </div>
      </div>
    </div>
  );
}
