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

export async function searchStudents(q: string, options: { baseId?: number } = {}) {
  const { baseId } = options

  // Fetch students with their classe
  const students = await db.query.etudiants.findMany({
    with: { classe: true },
  })

  const normalized = String(q || '').trim().toLowerCase()
  if (!normalized) return []

  const results = students.filter((s) => {
    const nom = String(s.nom || '').toLowerCase()
    const prenom = String(s.prenom || '').toLowerCase()
    const full = `${prenom} ${nom}`.trim()
    const full2 = `${nom} ${prenom}`.trim()

    const match = nom.includes(normalized) || prenom.includes(normalized) || full.includes(normalized) || full2.includes(normalized)

    if (!match) return false
    if (baseId && s.classe && (s.classe as any).baseId) {
      return Number((s.classe as any).baseId) === Number(baseId)
    }
    return true
  })

  // Return unsorted results (caller can sort if necessary)
  return results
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
