import { Prisma, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import prisma from "@/lib/prisma";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

const ALLOWED_ROLES: UserRole[] = ["STUDENT", "TUTOR"];

type SessionUser = {
  id?: string | null;
  role?: string | null;
};

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const pageParam = Number(searchParams.get("page"));
    const limitParam = Number(searchParams.get("limit"));
    const queryParam = searchParams.get("query") ?? "";

    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
    const limit =
      Number.isFinite(limitParam) && limitParam > 0 && limitParam <= 100
        ? limitParam
        : 10;

    const where =
      queryParam.trim() === ""
        ? undefined
        : {
            OR: [
              {
                name: {
                  contains: queryParam.trim(),
                  mode: "insensitive",
                },
              },
              {
                email: {
                  contains: queryParam.trim(),
                  mode: "insensitive",
                },
              },
            ],
          };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: { university: true },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const totalPages = total === 0 ? 1 : Math.ceil(total / limit);

    return NextResponse.json(
      {
        data: users,
        meta: {
          total,
          page,
          totalPages,
          limit,
        },
      },
      { status: 200 },
    );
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
    const session = await getServerSession(authOptions);
    const currentUser = session?.user as SessionUser | undefined;

    if (!currentUser?.id || currentUser.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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
