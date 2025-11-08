import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(
  request: Request,
  { params }: RouteParams,
) {
  const { id: universityId } = await params;

  if (!universityId) {
    return NextResponse.json(
      { error: "University ID is required." },
      { status: 400 },
    );
  }

  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name) {
    return NextResponse.json(
      { error: "University name is required." },
      { status: 400 },
    );
  }

  try {
    const updatedUniversity = await prisma.university.update({
      where: { id: universityId },
      data: { name },
    });

    return NextResponse.json(updatedUniversity, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "University not found." },
        { status: 404 },
      );
    }

    console.error("Failed to update university", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteParams,
) {
  const { id: universityId } = await params;

  if (!universityId) {
    return NextResponse.json(
      { error: "University ID is required." },
      { status: 400 },
    );
  }

  try {
    await prisma.university.delete({
      where: { id: universityId },
    });

    return NextResponse.json(
      { message: "University deleted successfully." },
      { status: 200 },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "University not found." },
        { status: 404 },
      );
    }

    console.error("Failed to delete university", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
