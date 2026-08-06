const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("=== USERS ===");
  const users = await prisma.$queryRawUnsafe(`SELECT * FROM User;`);
  console.log(users);

  console.log("=== PROFILES ===");
  const profiles = await prisma.$queryRawUnsafe(`SELECT * FROM Profile;`);
  console.log(profiles);
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
