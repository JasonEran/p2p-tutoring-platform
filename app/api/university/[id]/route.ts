import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

type RouteParams = {
  params: {
    id: string;
  };
};

export async function DELETE(
  request: Request,
  { params }: RouteParams,
) {
  const universityId = params?.id;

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
