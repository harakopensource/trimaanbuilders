import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;
let connected = false;

export async function connectDatabase(): Promise<void> {
  if (connected && mongoose.connection.readyState === 1) {
    return;
  }

  let uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    if (!memoryServer) {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'trimaan_realestate',
        },
      });
    }
    uri = memoryServer.getUri();
    console.log(`[DB] Connected to embedded MongoDB instance at ${uri}`);
  } else {
    console.log('[DB] Connecting to configured MONGODB_URI...');
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  connected = true;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connected = false;
}
