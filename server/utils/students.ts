export type ParsedStudent = { nom: string; prenom: string }

export function parseStudentsFromText(rawText: string, format: 'nom_prenom' | 'prenom_nom' = 'nom_prenom'): ParsedStudent[] {
  return rawText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/\s+/).filter(Boolean)
      if (parts.length < 2) {
        return null
      }

      if (format === 'prenom_nom') {
        return {
          prenom: parts[0],
          nom: parts.slice(1).join(' '),
        }
      }

      return {
        nom: parts[0],
        prenom: parts.slice(1).join(' '),
      }
    })
    .filter((student): student is ParsedStudent => Boolean(student))
}

export function sortStudents<T extends { nom: string; prenom: string }>(
  students: T[],
  sortBy: 'nom' | 'prenom' | 'aleatoire' = 'nom',
): T[] {
  const copy = [...students]

  if (sortBy === 'aleatoire') {
    return copy.sort(() => Math.random() - 0.5)
  }

  return copy.sort((a, b) => a[sortBy].localeCompare(b[sortBy], 'fr', { sensitivity: 'base' }))
}
