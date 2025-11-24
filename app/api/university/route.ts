import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(request: Request) {
  try {
    const universities = await prisma.university.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(universities, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch universities", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as { id?: string | null; role?: string | null } | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name) {
      return NextResponse.json(
        { error: "University name is required." },
        { status: 400 },
      );
    }

    const existing = await prisma.university.findUnique({
      where: { name },
    });

    if (existing) {
      return NextResponse.json(
        { error: "University name must be unique." },
        { status: 409 },
      );
    }

    const university = await prisma.university.create({
      data: { name },
    });

    return NextResponse.json(university, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "University name must be unique." },
        { status: 409 },
      );
    }

    console.error("Failed to create university", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
