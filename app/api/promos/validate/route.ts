import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

const buildInvalidResponse = (message: string) =>
  NextResponse.json({ valid: false, error: message }, { status: 400 });

const normalizeCode = (value: string) => value.trim().toUpperCase();

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const rawCode = typeof body?.code === "string" ? body.code : "";
    const code = normalizeCode(rawCode);

    if (!code) {
      return buildInvalidResponse("Promo code is required.");
    }

    const promo = await prisma.promoCode.findFirst({
      where: {
        code: { equals: code, mode: "insensitive" },
      },
    });

    if (!promo) {
      return buildInvalidResponse("Promo code not found.");
    }

    if (!promo.isActive) {
      return buildInvalidResponse("Promo code is no longer active.");
    }

    if (promo.maxUses !== null && promo.maxUses !== undefined) {
      if (promo.usedCount >= promo.maxUses) {
        return buildInvalidResponse("Promo code has been fully redeemed.");
      }
    }

    return NextResponse.json(
      { valid: true, percent: promo.discountPercent },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to validate promo code", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
