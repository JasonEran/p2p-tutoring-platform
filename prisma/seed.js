const { PrismaClient, UserRole } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
console.log("Resetting existing data...");
  await prisma.session.deleteMany();
  await prisma.course.deleteMany();
  await prisma.user.deleteMany();
  await prisma.university.deleteMany();

console.log("Seeding universities...");
  const [nyu, stanford] = await Promise.all([
    prisma.university.create({
      data: {
        name: "New York University",
      },
    }),
    prisma.university.create({
      data: {
        name: "Stanford University",
      },
    }),
  ]);

  const passwordHash = await bcrypt.hash("Password123!", 10);

console.log("Seeding tutors and students...");
  const tutors = await Promise.all([
    prisma.user.create({
      data: {
        name: "Dr. Jason Wu",
        email: "jason.wu@example.com",
        password: passwordHash,
        role: UserRole.TUTOR,
        universityId: nyu.id,
      },
    }),
    prisma.user.create({
      data: {
        name: "Prof. Alice Zhang",
        email: "alice.zhang@example.com",
        password: passwordHash,
        role: UserRole.TUTOR,
        universityId: stanford.id,
      },
    }),
    prisma.user.create({
      data: {
        name: "Dr. Maria Gomez",
        email: "maria.gomez@example.com",
        password: passwordHash,
        role: UserRole.TUTOR,
        universityId: stanford.id,
      },
    }),
  ]);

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

console.log("Seeding courses...");
  const courseData = [
    {
      code: "ECON-201",
      title: "Intermediate Microeconomics",
      universityId: nyu.id,
      syllabusText:
        "Study consumer behavior, producer theory, market structures, and welfare analysis. Apply calculus and constrained optimization to modern microeconomic problems.",
      tutorIndices: [0],
    },
    {
      code: "CS-245",
      title: "Machine Learning Foundations",
      universityId: stanford.id,
      syllabusText:
        "Covers supervised learning, gradient descent, neural networks, and model evaluation. Includes labs with Python and modern ML frameworks.",
      tutorIndices: [1, 2],
    },
    {
      code: "FIN-330",
      title: "Financial Modeling & Valuation",
      universityId: nyu.id,
      syllabusText:
        "Hands-on course using Excel and Python for cash-flow modeling, corporate valuation, and scenario analysis for investment banking contexts.",
      tutorIndices: [0, 2],
    },
  ];

  for (const course of courseData) {
    await prisma.course.create({
      data: {
        code: course.code,
        title: course.title,
        universityId: course.universityId,
        syllabusText: course.syllabusText,
        embeddingReady: false,
        tutors: {
          connect: course.tutorIndices.map((index) => ({
            id: tutors[index].id,
          })),
        },
      },
    });
  }

  console.log("Seed data successfully inserted.");
}

main()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
