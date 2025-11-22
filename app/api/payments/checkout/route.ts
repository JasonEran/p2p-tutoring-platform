import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import Stripe from "stripe";

import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import prisma from "@/lib/prisma";

type SessionUser = {
  id?: string;
  role?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const publicBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

export async function POST(request: Request) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    const sessionUser = sessionAuth?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!stripe || !publicBaseUrl) {
      return NextResponse.json(
        { error: "Payments are unavailable. Please contact support." },
        { status: 503 },
      );
    }

    const body = await request.json().catch(() => null);
    const sessionId =
      typeof body?.sessionId === "string" ? body.sessionId.trim() : "";

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required." },
        { status: 400 },
      );
    }

    const tutoringSession = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        tutor: true,
        course: true,
      },
    });

    if (
      !tutoringSession ||
      tutoringSession.studentId !== userId ||
      tutoringSession.isPaid
    ) {
      return NextResponse.json(
        { error: "Session not found or already paid." },
        { status: 404 },
      );
    }

    const hourlyRateDecimal = tutoringSession.tutor?.hourlyRate;
    const hourlyRate =
      typeof hourlyRateDecimal === "number"
        ? hourlyRateDecimal
        : hourlyRateDecimal
          ? Number(hourlyRateDecimal)
          : null;

    if (!hourlyRate || hourlyRate <= 0) {
      return NextResponse.json(
        { error: "Tutor has not configured a rate yet." },
        { status: 400 },
      );
    }

    const unitAmount = Math.round(Number(hourlyRate) * 100);

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${publicBaseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${publicBaseUrl}/dashboard`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            product_data: {
              name: "Tutoring Session",
              description: tutoringSession.course?.title ?? "Tutoring Session",
            },
            unit_amount: unitAmount,
          },
        },
      ],
      metadata: {
        sessionId: tutoringSession.id,
      },
    });

    await prisma.session.update({
      where: { id: tutoringSession.id },
      data: {
        stripeSessionId: checkoutSession.id,
        price: hourlyRate,
      },
    });

    return NextResponse.json(
      { url: checkoutSession.url },
      { status: 201 },
    );
  } catch (error) {
    console.error("Failed to create checkout session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
