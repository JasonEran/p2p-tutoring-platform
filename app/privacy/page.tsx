'use client';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <article className="prose prose-invert mx-auto max-w-3xl">
        <h1>Privacy Policy</h1>
        <p>
          Last updated: January 1, 2025
        </p>
        <p>
          P2P Tutors (“we”) respects your privacy. This policy explains what
          information we collect, how we use it, and your rights when using our
          platform.
        </p>
        <h2>Data Collection</h2>
        <p>
          We collect personal information you provide during registration,
          booking, messaging, and payment flows. This includes email, university
          affiliation, tutoring availability, transcripts, and session history.
        </p>
        <h2>Cookie Usage</h2>
        <p>
          We use cookies and similar technologies to maintain secure sessions,
          measure usage, and improve features. You may disable cookies in your
          browser, but some functionality may be limited.
        </p>
        <h2>Data Sharing</h2>
        <p>
          We only share personal data with essential service providers such as
          payment processors (Stripe) and email delivery (Resend). We never sell
          user data.
        </p>
        <h2>Security</h2>
        <p>
          All data is stored in encrypted databases and access is restricted to
          authorized personnel. We review our security practices regularly to
          align with industry standards.
        </p>
        <h2>Your Rights</h2>
        <p>
          You may request access, correction, or deletion of your personal data
          by contacting support@p2ptutors.com. We will comply with applicable
          laws and respond promptly.
        </p>
        <h2>Contact</h2>
        <p>
          If you have questions about this policy, reach out to
          legal@p2ptutors.com.
        </p>
      </article>
    </div>
  );
}
