import { asc, eq } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { classes, etudiants, troncCommunClasses } from '../db/schema'
import { parseStudentsFromText } from '../utils/students'

type ClassePayload = {
  description: string
  niveau: 'L1' | 'L2' | 'L3' | 'M1' | 'M2'
  filiere: string
  baseId: number
}

const nowIso = () => new Date().toISOString()

export async function listClasses(baseId?: number) {
  return db.query.classes.findMany({
    where: baseId ? eq(classes.baseId, baseId) : undefined,
    with: {
      etudiants: true,
    },
    orderBy: [asc(classes.description)],
  })
}

export async function getClasse(id: number) {
  return db.query.classes.findFirst({
    where: eq(classes.id, id),
    with: {
      etudiants: true,
    },
  })
}

export async function createClasse(payload: ClassePayload, studentsText?: string, format: 'nom_prenom' | 'prenom_nom' = 'nom_prenom') {
  const [classe] = await db.insert(classes).values({
    ...payload,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }).returning()

  if (!classe) {
    return null
  }

  if (studentsText?.trim()) {
    const students = parseStudentsFromText(studentsText, format).map((student) => ({
      ...student,
      classeId: classe.id,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }))
    if (students.length) {
      await db.insert(etudiants).values(students)
    }
  }

  return getClasse(classe.id)
}

export async function updateClasse(id: number, payload: Partial<ClassePayload>) {
  const [updated] = await db.update(classes)
    .set({
      ...payload,
      updatedAt: nowIso(),
    })
    .where(eq(classes.id, id))
    .returning({ id: classes.id })

  if (!updated) return null

  return getClasse(id)
}

export async function removeClasse(id: number) {
  const existing = await db.query.classes.findFirst({ where: eq(classes.id, id) })
  if (!existing) return false

  await db.transaction(async (tx) => {
    await tx.delete(etudiants).where(eq(etudiants.classeId, id))
    await tx.delete(troncCommunClasses).where(eq(troncCommunClasses.classeId, id))
    await tx.delete(classes).where(eq(classes.id, id))
  })
  return true
}

export async function addStudentsToClasse(classeId: number, studentsText: string, format: 'nom_prenom' | 'prenom_nom' = 'nom_prenom') {
  const students = parseStudentsFromText(studentsText, format).map((student) => ({
    ...student,
    classeId,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }))
  if (students.length) {
    await db.insert(etudiants).values(students)
  }

  return getClasse(classeId)
}
