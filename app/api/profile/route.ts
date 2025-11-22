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

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch profile", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as SessionUser | undefined;
    const userId = sessionUser?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const updates: {
      name?: string;
      bio?: string | null;
      hourlyRate?: number | null;
      transcriptUrl?: string | null;
    } = {};

    if (typeof body?.name === "string") {
      const name = body.name.trim();
      if (name) {
        updates.name = name;
      }
    }

    if (typeof body?.bio === "string") {
      const bio = body.bio.trim();
      updates.bio = bio || null;
    }

    if (body?.hourlyRate !== undefined) {
      const rateNumber = Number(body.hourlyRate);
      if (!Number.isNaN(rateNumber) && rateNumber >= 0) {
        updates.hourlyRate = rateNumber;
      } else if (body.hourlyRate === null || body.hourlyRate === "") {
        updates.hourlyRate = null;
      }
    }

    if (typeof body?.transcriptUrl === "string") {
      const transcriptUrl = body.transcriptUrl.trim();
      updates.transcriptUrl = transcriptUrl || null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided." },
        { status: 400 },
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updates,
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    console.error("Failed to update profile", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
