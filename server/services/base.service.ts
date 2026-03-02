import { desc, eq } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { bases } from '../db/schema'

const nowIso = () => new Date().toISOString()

export async function listBases() {
  return db.select().from(bases).orderBy(desc(bases.id))
}

export async function getBase(id: number) {
  return db.query.bases.findFirst({
    where: eq(bases.id, id),
    with: {
      classes: {
        with: {
          etudiants: true,
        },
      },
      troncs: true,
    },
  })
}

export async function createBase(description: string) {
  const [created] = await db.insert(bases).values({
    description,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }).returning()
  return created
}

export async function updateBase(id: number, description: string) {
  const [updated] = await db.update(bases)
    .set({
      description,
      updatedAt: nowIso(),
    })
    .where(eq(bases.id, id))
    .returning()

  return updated ?? null
}

export async function removeBase(id: number) {
  const existing = await db.query.bases.findFirst({ where: eq(bases.id, id) })
  if (!existing) return false

  await db.delete(bases).where(eq(bases.id, id))
  return true
}
