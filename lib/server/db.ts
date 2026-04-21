import { MongoClient } from "mongodb";

export type FavoriteDoc = {
  _id: string;
  favorites: string[];
};

const connectionString = process.env.CONNECTION_STRING;

if (!connectionString) {
  throw new Error("CONNECTION_STRING is not set");
}

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

const client = new MongoClient(connectionString);
const clientPromise = global._mongoClientPromise ?? client.connect();

if (process.env.NODE_ENV !== "production") {
  global._mongoClientPromise = clientPromise;
}

export async function getFavoritesCollection() {
  const mongoClient = await clientPromise;
  return mongoClient.db("user_data").collection<FavoriteDoc>("favorites");
}
