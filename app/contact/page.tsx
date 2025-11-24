'use client';

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <article className="prose prose-invert mx-auto max-w-3xl">
        <h1>Contact Us</h1>
        <p>
          For support inquiries, partnerships, or general questions, email us at{" "}
          <a href="mailto:support@aethernex.com">support@aethernex.com</a>.
        </p>
        <p>We respond to most messages within one business day.</p>
      </article>
    </div>
  );
}
