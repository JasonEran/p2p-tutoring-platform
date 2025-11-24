import type { PromoCode } from "@prisma/client";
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
const MIN_STRIPE_AMOUNT = 50;

const normalizePromoCode = (value: string) => value.trim().toUpperCase();

const validatePromoCode = async (rawCode: string) => {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    return { error: "Promo code cannot be empty." };
  }

  const promo = await prisma.promoCode.findFirst({
    where: {
      code: { equals: code, mode: "insensitive" },
    },
  });

  if (!promo) {
    return { error: "Promo code not found." };
  }

  if (!promo.isActive) {
    return { error: "Promo code is no longer active." };
  }

  if (promo.maxUses !== null && promo.maxUses !== undefined) {
    if (promo.usedCount >= promo.maxUses) {
      return { error: "Promo code has been fully redeemed." };
    }
  }

  return { promo };
};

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
    const rawPromoCode =
      typeof body?.promoCode === "string" ? body.promoCode : "";
    const promoCodeInput = rawPromoCode.trim();

    if (!sessionId) {
      return NextResponse.json(
        { error: "sessionId is required." },
        { status: 400 },
      );
    }

    let appliedPromo: PromoCode | null = null;
    if (promoCodeInput) {
      const promoResult = await validatePromoCode(promoCodeInput);
      if ("error" in promoResult) {
        return NextResponse.json(
          { error: promoResult.error },
          { status: 400 },
        );
      }
      appliedPromo = promoResult.promo;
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

    const baseUnitAmount = Math.round(Number(hourlyRate) * 100);

    const discountPercent = appliedPromo
      ? Math.min(Math.max(appliedPromo.discountPercent, 0), 100)
      : 0;

    let finalUnitAmount = Math.round(
      baseUnitAmount * (1 - discountPercent / 100),
    );
    if (!Number.isFinite(finalUnitAmount) || finalUnitAmount <= 0) {
      finalUnitAmount = MIN_STRIPE_AMOUNT;
    } else {
      finalUnitAmount = Math.max(finalUnitAmount, MIN_STRIPE_AMOUNT);
    }

    const productName = appliedPromo
      ? "Tutoring Session (Discounted)"
      : "Tutoring Session";
    const productDescriptionParts = [
      tutoringSession.course?.title ?? "Tutoring Session",
    ];
    if (appliedPromo) {
      productDescriptionParts.push(
        `${discountPercent}% off with ${appliedPromo.code.toUpperCase()}`,
      );
    }
    const productDescription = productDescriptionParts.join(" - ");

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
              name: productName,
              description: productDescription,
            },
            unit_amount: finalUnitAmount,
          },
        },
      ],
      metadata: {
        sessionId: tutoringSession.id,
        ...(appliedPromo
          ? {
              promoCode: appliedPromo.code,
              promoPercent: String(discountPercent),
            }
          : {}),
      },
    });

    await prisma.session.update({
      where: { id: tutoringSession.id },
      data: {
        stripeSessionId: checkoutSession.id,
        price: Number(finalUnitAmount) / 100,
      },
    });

    if (appliedPromo) {
      const incrementResult = await prisma.promoCode.updateMany({
        where: {
          id: appliedPromo.id,
          isActive: true,
          ...(appliedPromo.maxUses !== null &&
          appliedPromo.maxUses !== undefined
            ? {
                usedCount: { lt: appliedPromo.maxUses },
              }
            : {}),
        },
        data: {
          usedCount: { increment: 1 },
        },
      });

      if (incrementResult.count === 0) {
        console.warn(
          `Promo code ${appliedPromo.code} usage increment skipped due to maxUses constraint.`,
        );
      }
    }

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
