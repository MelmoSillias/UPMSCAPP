import { defineConfig } from 'drizzle-kit'

const databaseUrl = process.env.DATABASE_URL || 'file:data/upmsc.sqlite'

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: databaseUrl,
  },
  verbose: true,
  strict: true,
})
