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
      title: "Mr",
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

  // 9 Learning Areas (CBE-style examples)
  const areas = [
    { code: "ENG", name: "English" },
    { code: "KIS", name: "Kiswahili" },
    { code: "MAT", name: "Mathematics" },
    { code: "SCI", name: "Integrated Science" },
    { code: "SST", name: "Social Studies" },
    { code: "CRE", name: "CRE" },
    { code: "AGR", name: "Agriculture" },
    { code: "BST", name: "Business Studies" },
    { code: "PRE", name: "Pre-Technical Studies" },
  ];
  for (const a of areas) {
    await prisma.learningArea.upsert({
      where: { schoolId_code: { schoolId: school.id, code: a.code } },
      update: { name: a.name },
      create: { schoolId: school.id, code: a.code, name: a.name },
    });
  }

  // 9 Teachers
  const teacherNames = [
    { first: "John", last: "Kamau", title: "Mr" },
    { first: "Mary", last: "Wanjiku", title: "Mrs" },
    { first: "Peter", last: "Oloo", title: "Mr" },
    { first: "Grace", last: "Akinyi", title: "Miss" },
    { first: "James", last: "Mwangi", title: "Mr" },
    { first: "Ann", last: "Njeri", title: "Mrs" },
    { first: "David", last: "Otieno", title: "Mr" },
    { first: "Faith", last: "Chebet", title: "Miss" },
    { first: "Paul", last: "Kiptoo", title: "Mr" },
  ];
  for (let i = 0; i < teacherNames.length; i++) {
    const t = teacherNames[i];
    const tEmail = `teacher${i + 1}@vindex.local`;
    const tUser = await prisma.user.upsert({
      where: { email: tEmail },
      update: { firstName: t.first, lastName: t.last, title: t.title },
      create: {
        email: tEmail,
        username: `teacher${i + 1}`,
        firstName: t.first,
        lastName: t.last,
        title: t.title,
        passwordHash,
        isActive: true,
        isSuperuser: false,
      },
    });
    await prisma.staffProfile.upsert({
      where: { userId: tUser.id },
      update: { schoolId: school.id, role: "teacher", isApproved: true },
      create: { userId: tUser.id, schoolId: school.id, role: "teacher", isApproved: true },
    });
  }

  // 5 Students
  const students = [
    { adm: "ADM001", first: "Brian", surname: "Otieno", last: "", gender: "M" },
    { adm: "ADM002", first: "Faith", surname: "Akinyi", last: "", gender: "F" },
    { adm: "ADM003", first: "Kevin", surname: "Mwangi", last: "", gender: "M" },
    { adm: "ADM004", first: "Lucy", surname: "Njeri", last: "", gender: "F" },
    { adm: "ADM005", first: "Samuel", surname: "Kipchoge", last: "", gender: "M" },
  ];
  for (const s of students) {
    await prisma.learner.upsert({
      where: { schoolId_admissionNo: { schoolId: school.id, admissionNo: s.adm } },
      update: { firstName: s.first, surname: s.surname, lastName: s.last, gender: s.gender },
      create: { schoolId: school.id, admissionNo: s.adm, firstName: s.first, surname: s.surname, lastName: s.last, gender: s.gender, status: "active" },
    });
  }

  // Sample CBE grading scheme (school-specific)
  const existingScheme = await prisma.gradingScheme.findFirst({ where: { schoolId: school.id, name: "CBE Default" } });
  if (!existingScheme) {
    const scheme = await prisma.gradingScheme.create({
      data: {
        schoolId: school.id,
        name: "CBE Default",
        effectiveFrom: new Date(),
        notes: "Sample CBE grading bands",
        bands: {
          create: [
            { code: "EE", label: "Exceeding Expectation", minPct: 75, maxPct: 100, points: 4, descriptor: "Exceeds expectations" },
            { code: "ME", label: "Meeting Expectation", minPct: 50, maxPct: 74, points: 3, descriptor: "Meets expectations" },
            { code: "AE", label: "Approaching Expectation", minPct: 25, maxPct: 49, points: 2, descriptor: "Approaching expectations" },
            { code: "BE", label: "Below Expectation", minPct: 0, maxPct: 24, points: 1, descriptor: "Below expectations" },
          ],
        },
      },
    });
  }

  console.log("Seeded:", { school: school.name, email, password, areas: areas.length, teachers: teacherNames.length, students: students.length });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
