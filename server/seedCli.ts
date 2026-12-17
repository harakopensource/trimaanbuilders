import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from './db.ts';
import { seedDatabaseIfEmpty } from './seed.ts';

async function main() {
  await connectDatabase();
  await seedDatabaseIfEmpty();
  await disconnectDatabase();
  console.log('Seed script completed.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
