import mongoose from 'mongoose';
import { config } from './config.js';

export async function connectDatabase() {
  try {
    const connection = await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      maxPoolSize: 10,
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

export default connectDatabase;