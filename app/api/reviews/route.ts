import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type SessionUser = {
  id?: string;
  role?: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const studentId = sessionUser?.id;

    if (!studentId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);

    const sessionId =
      typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
    const ratingValue =
      typeof body?.rating === "number"
        ? body.rating
        : typeof body?.rating === "string"
          ? Number(body.rating)
          : NaN;
    const comment =
      typeof body?.comment === "string" ? body.comment.trim() : "";

    if (!sessionId || Number.isNaN(ratingValue)) {
      return NextResponse.json(
        { error: "sessionId and rating are required." },
        { status: 400 },
      );
    }

    if (ratingValue < 1 || ratingValue > 5) {
      return NextResponse.json(
        { error: "rating must be between 1 and 5." },
        { status: 400 },
      );
    }

    const sessionRecord = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        review: true,
      },
    });

    if (!sessionRecord || sessionRecord.studentId !== studentId) {
      return NextResponse.json(
        { error: "Session not found." },
        { status: 404 },
      );
    }

    if (sessionRecord.review) {
      return NextResponse.json(
        { error: "You have already reviewed this session." },
        { status: 409 },
      );
    }

    const review = await prisma.review.create({
      data: {
        rating: Math.round(ratingValue),
        comment: comment || null,
        sessionId: sessionRecord.id,
        studentId,
        tutorId: sessionRecord.tutorId,
      },
    });

    await prisma.session.update({
      where: { id: sessionRecord.id },
      data: {
        status: "COMPLETED",
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Failed to submit review", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
