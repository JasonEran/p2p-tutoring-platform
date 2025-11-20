import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

import prisma from "@/lib/prisma";

const ALLOWED_ROLES: UserRole[] = ["STUDENT", "TUTOR"];

export async function GET(request: Request) {
  try {
    const users = await prisma.user.findMany({
      include: { university: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(users, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch users", error);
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
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const roleInput =
      typeof body?.role === "string" ? body.role.trim().toUpperCase() : "";
    const universityId =
      typeof body?.universityId === "string"
        ? body.universityId.trim()
        : "";
    const password =
      typeof body?.password === "string" ? body.password : "";

    if (!name || !email || !roleInput || !universityId || !password) {
      return NextResponse.json(
        {
          error:
            "name, email, role, universityId, and password are required.",
        },
        { status: 400 },
      );
    }

    if (!ALLOWED_ROLES.includes(roleInput as UserRole)) {
      return NextResponse.json(
        { error: "role must be either STUDENT or TUTOR." },
        { status: 400 },
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        role: roleInput as UserRole,
        universityId,
        password: hashedPassword,
      },
      include: { university: true },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email already exists" },
        { status: 409 },
      );
    }

    console.error("Failed to create user", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
