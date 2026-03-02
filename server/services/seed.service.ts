import { and, eq } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { bases, classes, troncCommunClasses, troncCommuns } from '../db/schema'
import { classFixtures, defaultBaseDescription, troncFixtures } from '~~/data/fixtures.js'

type Niveau = 'L1' | 'L2' | 'L3' | 'M1' | 'M2'

type ClassFixture = {
  description: string
  niveau: Niveau
  filiere: string
}

type TroncFixture = {
  description: string
  niveau: Niveau
  classDescriptions: string[]
}

const nowIso = () => new Date().toISOString()

export async function ensureDefaultFixtures() {
  let base = await db.query.bases.findFirst({ where: eq(bases.description, defaultBaseDescription) })
  if (!base) {
    const [created] = await db.insert(bases).values({
      description: defaultBaseDescription,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }).returning()
    base = created
  }

  if (!base) return

  const baseId = base.id

  const classesByDescription = new Map<string, any>()

  for (const fixture of classFixtures as ClassFixture[]) {
    let classe = await db.query.classes.findFirst({
      where: and(
        eq(classes.baseId, baseId),
        eq(classes.description, fixture.description),
      ),
    })

    if (!classe) {
      const [created] = await db.insert(classes).values({
        baseId,
        description: fixture.description,
        niveau: fixture.niveau,
        filiere: fixture.filiere,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }).returning()
      classe = created
    }

    if (!classe) continue

    classesByDescription.set(fixture.description, classe)
  }

  for (const fixture of troncFixtures as TroncFixture[]) {
    let tronc = await db.query.troncCommuns.findFirst({
      where: and(
        eq(troncCommuns.baseId, baseId),
        eq(troncCommuns.description, fixture.description),
      ),
    })

    if (!tronc) {
      const [created] = await db.insert(troncCommuns).values({
        baseId,
        description: fixture.description,
        niveau: fixture.niveau,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      }).returning()
      tronc = created
    }

    if (!tronc) continue

    const linkedClasses = fixture.classDescriptions
      .map((description) => classesByDescription.get(description))
      .filter(Boolean)

    await db.delete(troncCommunClasses).where(eq(troncCommunClasses.troncCommunId, tronc.id))

    if (!linkedClasses.length) continue

    await db.insert(troncCommunClasses).values(
      linkedClasses.map((classe) => ({
        troncCommunId: tronc!.id,
        classeId: classe.id,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      })),
    )
  }
}