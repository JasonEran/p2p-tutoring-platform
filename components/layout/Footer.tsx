import Link from "next/link";

const FOOTER_LINKS = {
  platform: [
    { label: "Browse Tutors", href: "/search" },
    { label: "How it Works", href: "/#how-it-works" },
    { label: "Pricing (Waitlist)", href: "/#waitlist-form" },
  ],
  company: [
    { label: "About Us", href: "/about" },
    { label: "Careers", href: "/careers" },
    { label: "Contact", href: "/contact" },
  ],
  legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
  ],
};

export default function Footer() {
  return (
    <footer className="mt-20 bg-slate-950 text-slate-400">
      <div className="mx-auto w-full max-w-6xl px-6 py-16">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="text-lg font-semibold tracking-tight text-white">
              P2P Tutors
            </Link>
            <p className="mt-3 text-sm">
              Empowering students to teach students.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              © 2025 AetherNex Inc. All rights reserved.
            </p>
          </div>
          <FooterColumn title="Platform" links={FOOTER_LINKS.platform} />
          <FooterColumn title="Company" links={FOOTER_LINKS.company} />
          <FooterColumn title="Legal" links={FOOTER_LINKS.legal} />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-wide text-slate-200">
        {title}
      </p>
      <ul className="mt-3 space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="text-slate-400 transition hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
