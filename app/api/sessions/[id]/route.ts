import { Prisma, SessionStatus } from "@prisma/client";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Session id is required." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);
    const updates: {
      startTime?: Date;
      endTime?: Date;
      status?: SessionStatus;
    } = {};

    if (typeof body?.startTime === "string") {
      const date = new Date(body.startTime);
      if (Number.isNaN(date.getTime())) {
        return NextResponse.json(
          { error: "startTime must be a valid ISO date string." },
          { status: 400 },
        );
      }
      updates.startTime = date;
    }

    if (typeof body?.endTime === "string") {
      const date = new Date(body.endTime);
      if (Number.isNaN(date.getTime())) {
        return NextResponse.json(
          { error: "endTime must be a valid ISO date string." },
          { status: 400 },
        );
      }
      updates.endTime = date;
    }

    if (typeof body?.status === "string") {
      const normalized = body.status.toUpperCase() as SessionStatus;
      if (
        !["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].includes(
          normalized,
        )
      ) {
        return NextResponse.json(
          { error: "Invalid status value." },
          { status: 400 },
        );
      }
      updates.status = normalized;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 },
      );
    }

    const session = await prisma.session.update({
      where: { id },
      data: updates,
      include: {
        student: true,
        tutor: true,
      },
    });

    return NextResponse.json(session, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    console.error("Failed to update session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "Session id is required." },
        { status: 400 },
      );
    }

    await prisma.session.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Session deleted" }, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    console.error("Failed to delete session", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
