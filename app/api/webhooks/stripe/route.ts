import { NextResponse } from "next/server";
import Stripe from "stripe";

import prisma from "@/lib/prisma";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const stripe = stripeSecretKey
  ? new Stripe(stripeSecretKey, {
      apiVersion: "2024-06-20",
    })
  : null;

export async function POST(request: Request) {
  if (!stripe || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured." },
      { status: 500 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing Stripe signature." },
      { status: 400 },
    );
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return NextResponse.json(
      { error: "Invalid signature." },
      { status: 400 },
    );
  }

  if (event.type === "checkout.session.completed") {
    const checkoutSession = event.data.object as Stripe.Checkout.Session;
    const sessionId = checkoutSession.metadata?.sessionId;

    if (sessionId) {
      try {
        await prisma.session.update({
          where: { id: sessionId },
          data: {
            isPaid: true,
            status: "CONFIRMED",
            stripeSessionId: checkoutSession.id,
          },
        });
      } catch (error) {
        console.error("Failed to update session after payment", error);
        return NextResponse.json(
          { error: "Failed to update session." },
          { status: 500 },
        );
      }
    } else {
      console.warn("Stripe checkout session missing internal sessionId");
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
