const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log("=== TABLES ===");
  const tables = await prisma.$queryRawUnsafe(`SELECT name FROM sqlite_master WHERE type='table';`);
  console.log(tables);

  for (const t of tables) {
    const tableName = t.name;
    if (tableName.startsWith('_')) continue;
    console.log(`=== TABLE: ${tableName} ===`);
    try {
      const info = await prisma.$queryRawUnsafe(`PRAGMA table_info(${tableName});`);
      console.log("Columns:", info.map(c => `${c.name} (${c.type})`));
      const rows = await prisma.$queryRawUnsafe(`SELECT * FROM ${tableName} LIMIT 5;`);
      console.log("Sample Rows:", rows);
    } catch (err) {
      console.error(`Error querying ${tableName}:`, err.message);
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
