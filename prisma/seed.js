const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL || "admin@vindex.local";
  const password = process.env.SEED_ADMIN_PASSWORD || "Vindex@1234";
  const passwordHash = await bcrypt.hash(password, 12);

  const school = await prisma.school.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Vindex School",
      level: "junior",
      allowSmsLogin: false,
      allowPasswordLogin: true,
    },
  });

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: {
      email,
      username: "admin",
      firstName: "System",
      lastName: "Admin",
      passwordHash,
      isActive: true,
      isSuperuser: true,
    },
  });

  await prisma.staffProfile.upsert({
    where: { userId: user.id },
    update: { schoolId: school.id, role: "admin", isApproved: true },
    create: {
      userId: user.id,
      schoolId: school.id,
      role: "admin",
      isApproved: true,
      mustChangePassword: false,
    },
  });

  console.log("Seeded:", { school: school.name, email, password });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
