import { eq, inArray } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { etudiants } from '../db/schema'
import { sortStudents } from '../utils/students'

const nowIso = () => new Date().toISOString()

export async function listStudents(options: { classeId?: number; classeIds?: number[]; sortBy?: 'nom' | 'prenom' | 'aleatoire' } = {}) {
  const { classeId, classeIds, sortBy = 'nom' } = options
  const where = classeIds?.length
    ? inArray(etudiants.classeId, classeIds)
    : classeId
      ? eq(etudiants.classeId, classeId)
      : undefined

  const students = await db.query.etudiants.findMany({
    where,
    with: {
      classe: true,
    },
  })

  return sortStudents(students, sortBy)
}

export async function updateStudent(id: number, payload: Partial<{ nom: string; prenom: string; classeId: number }>) {
  const [updated] = await db.update(etudiants)
    .set({
      ...payload,
      updatedAt: nowIso(),
    })
    .where(eq(etudiants.id, id))
    .returning()

  return updated ?? null
}

export async function removeStudent(id: number) {
  const existing = await db.query.etudiants.findFirst({ where: eq(etudiants.id, id) })
  if (!existing) return false

  await db.delete(etudiants).where(eq(etudiants.id, id))
  return true
}

export async function swapStudentName(id: number) {
  const student = await db.query.etudiants.findFirst({ where: eq(etudiants.id, id) })
  if (!student) return null

  const [updated] = await db.update(etudiants)
    .set({
      nom: student.prenom,
      prenom: student.nom,
      updatedAt: nowIso(),
    })
    .where(eq(etudiants.id, id))
    .returning()

  return updated ?? null
}
