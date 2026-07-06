import { defineConfig, env } from "prisma/config";
import { config as dotenvConfig } from "dotenv";

// Load .env.local for the Prisma CLI (Next.js loads it automatically at runtime)
dotenvConfig({ path: ".env.local" });
dotenvConfig({ path: ".env" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
