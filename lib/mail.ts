import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;

const resend =
  resendApiKey && resendApiKey.trim().length > 0
    ? new Resend(resendApiKey)
    : null;

const fromAddress = "P2P Tutors <onboarding@resend.dev>";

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
  courseTitle: string,
) => {
  const trimmedEmail = email?.trim();
  if (!trimmedEmail) return;

  await safeSend({
    from: fromAddress,
    to: trimmedEmail,
    subject: `Session update: ${status}`,
    html: `<p>Hello,</p><p>Your session for <strong>${courseTitle || "your course"}</strong> is now marked as <strong>${status}</strong>. Please log in to review the latest details.</p>`,
  });
};
