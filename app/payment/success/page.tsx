'use client';

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PaymentSuccessPage() {
  const router = useRouter();

  useEffect(() => {
    const timeout = setTimeout(() => {
      router.push("/dashboard");
    }, 5000);

    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-background)] px-4 py-10 text-[var(--color-text)]">
      <div className="flex max-w-xl flex-col items-center gap-6 rounded-3xl border border-gray-200 bg-white p-10 text-center shadow-xl">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl text-green-600">
          ✓
        </div>
        <div>
          <h1 className="text-3xl font-semibold text-gray-900">
            Payment Successful!
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Your session has been confirmed. You&apos;ll be redirected to your
            dashboard shortly.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-full bg-[var(--color-primary)] px-6 py-3 text-sm font-semibold text-white shadow hover:bg-[#111827]"
        >
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
