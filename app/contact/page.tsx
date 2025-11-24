import { redirect } from "next/navigation";

import { logActivity } from "@/lib/logger";

async function submitContact(formData: FormData) {
  "use server";

  const name = (formData.get("name") as string | null)?.trim() ?? "";
  const email = (formData.get("email") as string | null)?.trim() ?? "";
  const message = (formData.get("message") as string | null)?.trim() ?? "";

  await logActivity("CONTACT_FORM", {
    name,
    email,
    message,
  });

  redirect("/contact?sent=1");
}

type ContactPageProps = {
  searchParams?: {
    sent?: string;
  };
};

export default function ContactPage({ searchParams }: ContactPageProps) {
  const isSuccess = searchParams?.sent === "1";

  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto flex max-w-4xl flex-col gap-10">
        <section className="space-y-5 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-300">
            Say hello
          </p>
          <h1 className="text-4xl font-semibold text-white md:text-5xl">
            Let&apos;s build better learning experiences
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-slate-300">
            Whether you want a campus partnership, API access, or product help,
            we respond personally within one business day.
          </p>
        </section>

        {isSuccess ? (
          <div className="rounded-3xl border border-emerald-400/40 bg-emerald-500/10 p-6 text-center text-emerald-100">
            Thanks for reaching out—our founders just received your note and will
            reply soon.
          </div>
        ) : null}

        <form
          action={submitContact}
          className="space-y-6 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-2xl shadow-black/20"
        >
          <div className="grid gap-6 md:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-semibold uppercase tracking-wide text-slate-200">
              Name
              <input
                name="name"
                type="text"
                required
                placeholder="Jordan Wei"
                className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-base font-normal text-white outline-none transition focus:border-sky-300"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold uppercase tracking-wide text-slate-200">
              Email
              <input
                name="email"
                type="email"
                required
                placeholder="you@university.edu"
                className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-base font-normal text-white outline-none transition focus:border-sky-300"
              />
            </label>
          </div>
          <label className="flex flex-col gap-2 text-sm font-semibold uppercase tracking-wide text-slate-200">
            Message
            <textarea
              name="message"
              rows={6}
              required
              placeholder="Tell us about your campus, your syllabus, or your idea..."
              className="rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3 text-base font-normal text-white outline-none transition focus:border-sky-300"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-full bg-gradient-to-r from-sky-500 via-fuchsia-500 to-orange-500 px-6 py-3 text-center text-sm font-semibold uppercase tracking-wide text-white transition hover:opacity-95"
          >
            Send message
          </button>
        </form>
      </div>
    </div>
  );
}
