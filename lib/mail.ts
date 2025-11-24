import { Resend } from "resend";
import * as ics from "ics";

const resendApiKey = process.env.RESEND_API_KEY;

const resend =
  resendApiKey && resendApiKey.trim().length > 0
    ? new Resend(resendApiKey)
    : null;

const fromAddress = "P2P Tutors <onboarding@resend.dev>";
const appBaseUrl =
  process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "") ?? "https://p2p-tutors.example.com";

const safeSend = async (payload: Parameters<Resend["emails"]["send"]>[0]) => {
  if (!resend) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("Resend client not configured. Skipping email send.");
    }
    return;
  }

  try {
    await resend.emails.send(payload);
  } catch (error) {
    console.error("Resend send failed", error);
  }
};

export const sendWelcomeEmail = async (email: string, name: string) => {
  const trimmedEmail = email?.trim();
  if (!trimmedEmail) return;

  await safeSend({
    from: fromAddress,
    to: trimmedEmail,
    subject: "Welcome to P2P Tutors",
    html: `<p>Hi ${name || "there"},</p><p>Welcome to P2P Tutors! We're excited to help you connect with fellow students for tutoring sessions.</p>`,
  });
};

export const sendNewMessageEmail = async (
  email: string,
  senderName: string,
) => {
  const trimmedEmail = email?.trim();
  if (!trimmedEmail) return;

  await safeSend({
    from: fromAddress,
    to: trimmedEmail,
    subject: "You have a new message",
    html: `<p>Hi there,</p><p>${senderName || "A fellow student"} just sent you a new message on P2P Tutors. Log in to your inbox to reply.</p>`,
  });
};

export const sendSessionStatusEmail = async (
  email: string,
  status: string,
  session?: SessionDetails,
) => {
  const trimmedEmail = email?.trim();
  if (!trimmedEmail) return;

  const courseTitle = session?.course?.title ?? "your course";
  const attachments =
    session && status.toUpperCase() === "CONFIRMED"
      ? (() => {
          const icsContent = generateIcsAttachment(session);
          return icsContent
            ? [
                {
                  filename: "session-invite.ics",
                  content: icsContent,
                  type: "text/calendar",
                },
              ]
            : undefined;
        })()
      : undefined;

  await safeSend({
    from: fromAddress,
    to: trimmedEmail,
    subject: `Session update: ${status}`,
    html: `<p>Hello,</p><p>Your session for <strong>${courseTitle}</strong> is now marked as <strong>${status}</strong>. Please log in to review the latest details.</p>`,
    attachments,
  });
};

export const sendWaitlistEmail = async (
  email: string,
  options?: {
    subject?: string;
    firstName?: string;
  },
) => {
  const trimmedEmail = email?.trim();
  if (!trimmedEmail) return;

  const subject = options?.subject ?? "You're on the list!";
  const firstName = options?.firstName ?? "friend";

  await safeSend({
    from: fromAddress,
    to: trimmedEmail,
    subject,
    html: `<p>Hi ${firstName},</p><p>Thanks for joining the P2P Tutors waitlist. We’ll reach out the moment early access opens at your university.</p>`,
  });
};
const toUtcArray = (date: Date): [number, number, number, number, number] => [
  date.getUTCFullYear(),
  date.getUTCMonth() + 1,
  date.getUTCDate(),
  date.getUTCHours(),
  date.getUTCMinutes(),
];

type SessionDetails = {
  id?: string;
  startTime?: string | Date;
  endTime?: string | Date;
  course?: { title?: string | null };
  tutor?: { name?: string | null };
};

const generateIcsAttachment = (session?: SessionDetails) => {
  if (!session?.startTime || !session?.endTime) {
    return null;
  }

  const startDate = new Date(session.startTime);
  const endDate = new Date(session.endTime);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    endDate <= startDate
  ) {
    return null;
  }

  const durationMinutes = Math.max(
    1,
    Math.round((endDate.getTime() - startDate.getTime()) / 60000),
  );

  const eventTitle = `Tutoring: ${session.course?.title ?? "Session"}`;
  const tutorName = session.tutor?.name ?? "your tutor";
  const sessionLink = `${appBaseUrl}/room/${session.id ?? ""}`;

  const { error, value } = ics.createEvent({
    title: eventTitle,
    description: `Session with ${tutorName}. Join link: ${sessionLink}`,
    duration: { minutes: durationMinutes },
    start: toUtcArray(startDate),
    startInputType: "utc",
    url: sessionLink,
    location: "P2P Tutors Online Classroom",
    productId: "p2p-tutoring-platform",
    alarms: [
      {
        action: "display",
        description: "Upcoming tutoring session",
        trigger: { minutes: 15, before: true },
      },
    ],
  });

  if (error || !value) {
    console.error("Failed to generate ICS event", error);
    return null;
  }

  return value;
};
