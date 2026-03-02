import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { classes, troncCommunClasses, troncCommuns } from '../db/schema'
import { listStudents } from './student.service'

type TroncPayload = {
  description: string
  baseId: number
  niveau: 'L1' | 'L2' | 'L3' | 'M1' | 'M2'
  classIds: number[]
}

const nowIso = () => new Date().toISOString()

async function attachClassesToTroncs<T extends { id: number }>(troncs: T[]) {
  if (!troncs.length) return troncs.map((tronc) => ({ ...tronc, classes: [] as any[] }))

  const troncIds = troncs.map((tronc) => tronc.id)
  const links = await db.select({
    troncId: troncCommunClasses.troncCommunId,
    classe: classes,
  })
    .from(troncCommunClasses)
    .innerJoin(classes, eq(classes.id, troncCommunClasses.classeId))
    .where(inArray(troncCommunClasses.troncCommunId, troncIds))

  const classesByTronc = new Map<number, any[]>()
  for (const link of links) {
    const troncId = Number(link.troncId)
    if (!classesByTronc.has(troncId)) {
      classesByTronc.set(troncId, [])
    }
    classesByTronc.get(troncId)!.push(link.classe)
  }

  return troncs.map((tronc) => ({
    ...tronc,
    classes: classesByTronc.get(tronc.id) || [],
  }))
}

async function replaceTroncClasses(troncId: number, classIds: number[]) {
  await db.delete(troncCommunClasses).where(eq(troncCommunClasses.troncCommunId, troncId))

  const uniqueClassIds = [...new Set(classIds)].filter((id) => Number.isInteger(id) && id > 0)
  if (!uniqueClassIds.length) return

  const rows = uniqueClassIds.map((classeId) => ({
    troncCommunId: troncId,
    classeId,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }))

  await db.insert(troncCommunClasses).values(rows)
}

export async function listTroncs(baseId?: number) {
  const troncs = await db.select().from(troncCommuns)
    .where(baseId ? eq(troncCommuns.baseId, baseId) : undefined)
    .orderBy(asc(troncCommuns.description))

  return attachClassesToTroncs(troncs)
}

export async function getTronc(id: number) {
  const tronc = await db.query.troncCommuns.findFirst({ where: eq(troncCommuns.id, id) })
  if (!tronc) return null

  const [result] = await attachClassesToTroncs([tronc])
  return result ?? null
}

export async function createTronc(payload: TroncPayload) {
  const { classIds, ...troncData } = payload
  const [tronc] = await db.insert(troncCommuns).values({
    ...troncData,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }).returning()

  if (!tronc) return null

  await replaceTroncClasses(tronc.id, classIds)
  return getTronc(tronc.id)
}

export async function updateTronc(id: number, payload: Partial<TroncPayload>) {
  const tronc = await db.query.troncCommuns.findFirst({ where: eq(troncCommuns.id, id) })
  if (!tronc) return null

  const { classIds, ...data } = payload
  if (Object.keys(data).length) {
    await db.update(troncCommuns)
      .set({
        ...data,
        updatedAt: nowIso(),
      })
      .where(eq(troncCommuns.id, id))
  }

  if (classIds) {
    await replaceTroncClasses(id, classIds)
  }

  return getTronc(id)
}

export async function removeTronc(id: number) {
  const tronc = await db.query.troncCommuns.findFirst({ where: eq(troncCommuns.id, id) })
  if (!tronc) return false

  await db.transaction(async (tx) => {
    await tx.delete(troncCommunClasses).where(eq(troncCommunClasses.troncCommunId, id))
    await tx.delete(troncCommuns).where(eq(troncCommuns.id, id))
  })

  return true
}

export async function listTroncStudents(id: number, options: { sortBy?: 'nom' | 'prenom' | 'aleatoire'; groupByClass?: boolean } = {}) {
  const tronc = await getTronc(id)
  if (!tronc) return null

  const troncClasses = Array.isArray(tronc.classes) ? tronc.classes : []
  const classeIds = troncClasses
    .map((classe) => Number(classe?.id))
    .filter((value) => Number.isInteger(value) && value > 0)

  if (!classeIds.length) {
    return options.groupByClass
      ? {
          tronc,
          grouped: troncClasses.map((classe) => ({ classe, students: [] })),
        }
      : {
          tronc,
          students: [],
        }
  }

  const students = await listStudents({ classeIds, sortBy: options.sortBy })

  if (!options.groupByClass) {
    return {
      tronc,
      students,
    }
  }

  const grouped = troncClasses.map((classe) => ({
    classe,
    students: students.filter((student) => Number(student.classeId) === Number(classe.id)),
  }))

  return {
    tronc,
    grouped,
  }
}
