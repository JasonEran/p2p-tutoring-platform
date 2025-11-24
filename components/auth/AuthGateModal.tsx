'use client';

import Link from "next/link";

type AuthGateModalProps = {
  isOpen: boolean;
  onClose: () => void;
  tutorName?: string;
  callbackUrl?: string;
};

export default function AuthGateModal({
  isOpen,
  onClose,
  tutorName,
  callbackUrl,
}: AuthGateModalProps) {
  if (!isOpen) return null;

  const encodedCallback = callbackUrl
    ? encodeURIComponent(callbackUrl)
    : undefined;
  const registerHref = encodedCallback
    ? `/register?callbackUrl=${encodedCallback}`
    : "/register";
  const loginHref = encodedCallback
    ? `/login?callbackUrl=${encodedCallback}`
    : "/login";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6">
      <div className="w-full max-w-md rounded-3xl border border-gray-800 bg-[#0e111b] p-8 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-indigo-300">
              Exclusive Access
            </p>
            <h2 className="mt-2 text-2xl font-semibold leading-snug text-white">
              Join the Inner Circle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close"
          >
            ?
          </button>
        </div>
        <div className="mt-6 space-y-3 text-sm text-gray-200">
          <p>
            To book a session with{" "}
            <span className="font-semibold text-white">
              {tutorName ?? "this tutor"}
            </span>
            , you need to be a verified student.
          </p>
          <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-amber-100">
            ?? Private Beta: Use invite code{" "}
            <span className="font-mono text-white">NUS2025</span> to skip the waitlist.
          </p>
        </div>
        <div className="mt-8 flex flex-col gap-3">
          <Link
            href={registerHref}
            className="rounded-full bg-gradient-to-r from-fuchsia-500 via-pink-500 to-orange-500 px-5 py-3 text-center text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
            onClick={onClose}
          >
            Register Now
          </Link>
          <Link
            href={loginHref}
            className="rounded-full border border-white/20 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-white/10"
            onClick={onClose}
          >
            Log In
          </Link>
        </div>
      </div>
    </div>
  );
}
