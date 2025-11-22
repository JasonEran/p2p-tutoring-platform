import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";

import prisma from "@/lib/prisma";

const seedToken = process.env.SEED_ACCESS_TOKEN;

const SEED_USERS = [
  {
    name: "Dr. Jason Wu",
    email: "jason.wu@example.com",
    role: UserRole.TUTOR,
  },
  {
    name: "Prof. Alice Zhang",
    email: "alice.zhang@example.com",
    role: UserRole.TUTOR,
  },
  {
    name: "Dr. Maria Gomez",
    email: "maria.gomez@example.com",
    role: UserRole.TUTOR,
  },
  {
    name: "Student Ben",
    email: "ben.student@example.com",
    role: UserRole.STUDENT,
  },
  {
    name: "Student Chloe",
    email: "chloe.student@example.com",
    role: UserRole.STUDENT,
  },
];

export async function POST(request: Request) {
  if (!seedToken) {
    return NextResponse.json(
      { error: "Seed token not configured on server." },
      { status: 500 },
    );
  }

  const body = await request.json().catch(() => null);
  const token =
    typeof body?.token === "string"
      ? body.token
      : request.headers.get("x-seed-token");

  if (token !== seedToken) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    await prisma.session.deleteMany();
    await prisma.course.deleteMany();
    await prisma.user.deleteMany();
    await prisma.university.deleteMany();

    const [nyu, stanford] = await Promise.all([
      prisma.university.create({ data: { name: "New York University" } }),
      prisma.university.create({ data: { name: "Stanford University" } }),
    ]);

    const passwordHash = await bcrypt.hash("Password123!", 10);

    const [jason, alice, maria] = await Promise.all(
      SEED_USERS.slice(0, 3).map((user, index) =>
        prisma.user.create({
          data: {
            name: user.name,
            email: user.email,
            password: passwordHash,
            role: user.role,
            universityId: index === 0 ? nyu.id : stanford.id,
          },
        }),
      ),
    );

    await prisma.user.createMany({
      data: [
        {
          name: "Student Ben",
          email: "ben.student@example.com",
          password: passwordHash,
          role: UserRole.STUDENT,
          universityId: nyu.id,
        },
        {
          name: "Student Chloe",
          email: "chloe.student@example.com",
          password: passwordHash,
          role: UserRole.STUDENT,
          universityId: stanford.id,
        },
      ],
    });

    const courseDefinitions = [
      {
        code: "ECON-201",
        title: "Intermediate Microeconomics",
        universityId: nyu.id,
        syllabusText:
          "Study consumer behavior, producer theory, market structures, and welfare analysis. Apply calculus and constrained optimization to modern microeconomic problems.",
        tutors: [jason],
      },
      {
        code: "CS-245",
        title: "Machine Learning Foundations",
        universityId: stanford.id,
        syllabusText:
          "Covers supervised learning, gradient descent, neural networks, and model evaluation. Includes labs with Python and modern ML frameworks.",
        tutors: [alice, maria],
      },
      {
        code: "FIN-330",
        title: "Financial Modeling & Valuation",
        universityId: nyu.id,
        syllabusText:
          "Hands-on course using Excel and Python for cash-flow modeling, corporate valuation, and scenario analysis for investment banking contexts.",
        tutors: [jason, maria],
      },
    ];

    for (const course of courseDefinitions) {
      await prisma.course.create({
        data: {
          code: course.code,
          title: course.title,
          universityId: course.universityId,
          syllabusText: course.syllabusText,
          embeddingReady: false,
          tutors: {
            connect: course.tutors.map((tutor) => ({ id: tutor.id })),
          },
        },
      });
    }

    return NextResponse.json(
      {
        message: "Seed completed.",
        universities: 2,
        tutors: 3,
        students: 2,
        courses: courseDefinitions.length,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Seed failed", error);
    return NextResponse.json(
      { error: "Seed failed. Check logs for details." },
      { status: 500 },
    );
  }
}
