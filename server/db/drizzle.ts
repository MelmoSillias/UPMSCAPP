import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { sql } from 'drizzle-orm'
import * as schema from './schema'

const databaseUrl = process.env.DATABASE_URL || 'file:data/upmsc.sqlite'

export const libsql = createClient({
  url: databaseUrl,
})

export const db = drizzle(libsql, { schema })

export type Database = typeof db

export async function initDbSchema() {
  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "Bases" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "description" text NOT NULL UNIQUE,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL
    )
  `)

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "Classes" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "description" text NOT NULL,
      "niveau" text NOT NULL,
      "filiere" text NOT NULL,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL,
      "baseId" integer,
      FOREIGN KEY ("baseId") REFERENCES "Bases"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `)

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "Etudiants" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "nom" text NOT NULL,
      "prenom" text NOT NULL,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL,
      "classeId" integer,
      FOREIGN KEY ("classeId") REFERENCES "Classes"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `)

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "TroncCommuns" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "description" text NOT NULL,
      "niveau" text NOT NULL,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL,
      "baseId" integer,
      FOREIGN KEY ("baseId") REFERENCES "Bases"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `)

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "TroncCommunClasses" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL,
      "troncCommunId" integer,
      "classeId" integer,
      FOREIGN KEY ("troncCommunId") REFERENCES "TroncCommuns"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      FOREIGN KEY ("classeId") REFERENCES "Classes"("id") ON DELETE CASCADE ON UPDATE CASCADE
    )
  `)

  await db.run(sql`
    CREATE TABLE IF NOT EXISTS "PrintPreferences" (
      "id" integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      "listType" text NOT NULL,
      "targetType" text NOT NULL,
      "targetId" integer NOT NULL,
      "options" text NOT NULL,
      "createdAt" text NOT NULL,
      "updatedAt" text NOT NULL
    )
  `)
}
