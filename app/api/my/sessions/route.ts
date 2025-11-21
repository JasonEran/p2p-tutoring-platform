import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sessions = await prisma.session.findMany({
      where: {
        studentId: userId,
      },
      include: {
        course: true,
        tutor: true,
      },
      orderBy: {
        startTime: "asc",
      },
    });

    return NextResponse.json(sessions, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch student sessions", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

