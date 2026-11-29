import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SA_EMAIL || "admin@example.com";
  const username = process.env.SA_USERNAME || "superadmin";
  const password = process.env.SA_PASSWORD || "ChangeMe123!";
  const firstName = process.env.SA_FIRST || "Super";
  const lastName = process.env.SA_LAST || "Admin";

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    update: { isSuperuser: true, isActive: true, passwordHash, username },
    create: {
      email,
      username,
      passwordHash,
      firstName,
      lastName,
      isActive: true,
      isSuperuser: true,
    },
  });

  console.log("Superadmin ready:", { id: user.id, email: user.email, username: user.username });
  console.log("Login at /login with that email/username and the password you set.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
