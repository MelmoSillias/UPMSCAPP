import { listClasses } from './class.service'
import { listTroncs } from './tronc.service'

export async function getStats(baseId?: number) {
  const classes = await listClasses(baseId)
  const troncs = await listTroncs(baseId)

  const classCountById = new Map<number, number>()
  for (const c of classes) {
    classCountById.set(Number(c.id), Array.isArray(c.etudiants) ? c.etudiants.length : 0)
  }

  const totalStudents = Array.from(classCountById.values()).reduce((sum, v) => sum + v, 0)

  const levels = ['L1', 'L2', 'L3', 'M1', 'M2']
  const byLevel = levels.map((niveau) => {
    const classesOfLevel = classes.filter((classe) => classe.niveau === niveau)
    const count = classesOfLevel.reduce((sum, classe) => sum + (classCountById.get(Number(classe.id)) || 0), 0)
    return { niveau, count }
  })

  const byClass = classes
    .map((classe) => ({
      id: classe.id,
      description: classe.description,
      niveau: classe.niveau,
      count: classCountById.get(Number(classe.id)) || 0,
    }))
    .sort((a, b) => String(a.description).localeCompare(String(b.description), 'fr', { sensitivity: 'base' }))

  const byTronc = (troncs || []).map((tronc: any) => {
    const troncClasses = Array.isArray(tronc.classes) ? tronc.classes : []
    const count = troncClasses.reduce((sum: number, classe: any) => sum + (classCountById.get(Number(classe.id)) || 0), 0)
    return {
      id: tronc.id,
      description: tronc.description,
      niveau: tronc.niveau,
      classTotal: troncClasses.length,
      count,
    }
  }).sort((a: any, b: any) => String(a.description).localeCompare(String(b.description), 'fr', { sensitivity: 'base' }))

  return {
    totalStudents,
    byLevel,
    byClass,
    byTronc,
  }
}
