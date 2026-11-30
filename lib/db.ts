import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const g = globalThis as unknown as { db?: PrismaClient };

export const db =
  g.db ??
  new PrismaClient({
    // pg traite déjà « require » comme « verify-full » et l'avertit ; l'URL reste inchangée pour psql/pg_dump.
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL?.replace(
        "sslmode=require",
        "sslmode=verify-full",
      ),
    }),
  });

if (process.env.NODE_ENV !== "production") g.db = db;
