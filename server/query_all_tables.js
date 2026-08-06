const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tables = await prisma.$queryRawUnsafe(`SELECT name FROM sqlite_master WHERE type='table';`);
  console.log("Found tables:", tables.map(t => t.name));

  for (const t of tables) {
    const tableName = t.name;
    if (tableName.startsWith('_')) continue;
    try {
      const [{ count }] = await prisma.$queryRawUnsafe(`SELECT count(*) as count FROM ${tableName};`);
      console.log(`Table: ${tableName} -> ${count} rows`);
    } catch (err) {
      console.error(`Error counting ${tableName}:`, err.message);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
