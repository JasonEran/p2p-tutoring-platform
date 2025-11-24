import { Prisma, UserRole } from "@prisma/client";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

type Params = {
  params: Promise<{
    id: string;
  }>;
};

type SessionUser = {
  id?: string | null;
  role?: string | null;
};

export async function GET(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "User id is required." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      include: { university: true, teachableCourses: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user, { status: 200 });
  } catch (error) {
    console.error("Failed to fetch user", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "User id is required." },
        { status: 400 },
      );
    }

    const body = await request.json().catch(() => null);

    const updates: {
      name?: string;
      email?: string;
      role?: UserRole;
    } = {};

    if (typeof body?.name === "string") {
      const name = body.name.trim();
      if (name) {
        updates.name = name;
      }
    }

    if (typeof body?.email === "string") {
      const email = body.email.trim();
      if (email) {
        updates.email = email;
      }
    }

    if (typeof body?.role === "string") {
      const roleInput = body.role.trim().toUpperCase();
      if (
        roleInput === "STUDENT" ||
        roleInput === "TUTOR" ||
        roleInput === "ADMIN"
      ) {
        updates.role = roleInput as UserRole;
      } else {
        return NextResponse.json(
          { error: "Invalid role supplied." },
          { status: 400 },
        );
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update." },
        { status: 400 },
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updates,
      include: { university: true },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json(
          { error: "Email already exists" },
          { status: 409 },
        );
      }

      if (error.code === "P2025") {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }
    }

    console.error("Failed to update user", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "User id is required." },
        { status: 400 },
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ message: "User deleted" }, { status: 200 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    console.error("Failed to delete user", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
