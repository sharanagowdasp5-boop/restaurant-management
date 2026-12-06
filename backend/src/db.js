import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDatabase() {
  dns.setDefaultResultOrder('ipv4first');
  dns.setServers(config.dnsServers);

  try {
    const connection = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      maxPoolSize: 10,
      minPoolSize: 0,
      waitQueueTimeoutMS: 10000,
      bufferCommands: false,
      ...(/^mongodb\+srv:\/\//i.test(config.mongoUri) ? { tls: true } : {}),
    });

    console.info(`MongoDB connected: ${connection.connection.host}`);
    return connection.connection;
  } catch (error) {
    const details = error instanceof Error ? error.message : 'Unknown connection error';
    throw new Error(
      `MongoDB connection failed. Check the URI, database user/password, Atlas IP access list, and DNS/network access. Details: ${details}`,
      { cause: error },
    );
  }
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}

export default connectDatabase;