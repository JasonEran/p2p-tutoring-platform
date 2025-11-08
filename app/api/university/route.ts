import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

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
