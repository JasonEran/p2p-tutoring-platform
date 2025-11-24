'use client';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <article className="prose prose-invert mx-auto max-w-3xl">
        <h1>Terms of Service</h1>
        <p>Last updated: January 1, 2025</p>
        <p>
          These terms govern your use of P2P Tutors (“we” or “us”). By accessing
          or using the platform you agree to these terms.
        </p>
        <h2>Account Eligibility</h2>
        <p>
          You must be at least 18 years old or have parental consent. You are
          responsible for maintaining the confidentiality of your account.
        </p>
        <h2>User Conduct</h2>
        <ul>
          <li>Provide accurate information, including transcripts.</li>
          <li>Respect community guidelines and prohibit harassment.</li>
          <li>Use the platform only for legitimate, educational tutoring.</li>
        </ul>
        <h2>Payments</h2>
        <p>
          All payments are processed via Stripe. By booking sessions you agree to
          their terms. We may hold payouts if suspicious activity is detected.
        </p>
        <h2>Intellectual Property</h2>
        <p>
          All content and trademarks are owned by P2P Tutors or its licensors.
          You may not copy or distribute platform content without permission.
        </p>
        <h2>Limitation of Liability</h2>
        <p>
          We provide the platform “as is”. We are not liable for indirect or
          incidental damages arising from use of the service.
        </p>
        <h2>Termination</h2>
        <p>
          We may suspend or terminate accounts for violations of these terms or
          suspicious behavior.
        </p>
        <h2>Changes</h2>
        <p>
          We may update these terms from time to time. Continued use after
          changes constitutes acceptance of the revised terms.
        </p>
        <p>
          For questions contact legal@p2ptutors.com.
        </p>
      </article>
    </div>
  );
}
