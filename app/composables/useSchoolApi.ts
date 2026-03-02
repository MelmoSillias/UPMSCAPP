type ListType = 'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee'
type TargetType = 'classe' | 'tronc'

export function useSchoolApi() {
  const listBases = () => $fetch('/api/bases')
  const createBase = (payload: { description: string }) => $fetch('/api/bases', { method: 'POST', body: payload })

  const listClasses = (baseId: number) => $fetch('/api/classes', { query: { baseId } })
  const createClasse = (payload: any) => $fetch('/api/classes', { method: 'POST', body: payload })
  const updateClasse = (id: number, payload: any) => $fetch(`/api/classes/${id}`, { method: 'PUT', body: payload })
  const removeClasse = (id: number) => $fetch(`/api/classes/${id}`, { method: 'DELETE' })
  const addStudentsToClasse = (id: number, payload: any) => $fetch(`/api/classes/${id}/students`, { method: 'POST', body: payload })

  const listStudents = (classeId: number, sortBy: 'nom' | 'prenom' | 'aleatoire') =>
    $fetch('/api/students', { query: { classeId, sortBy } })
  const searchStudents = (q: string) => $fetch('/api/students', { query: { q } })
  const updateStudent = (id: number, payload: any) => $fetch(`/api/students/${id}`, { method: 'PUT', body: payload })
  const removeStudent = (id: number) => $fetch(`/api/students/${id}`, { method: 'DELETE' })
  const swapStudent = (id: number) => $fetch(`/api/students/${id}/swap`, { method: 'POST' })

  const listTroncs = (baseId: number) => $fetch('/api/troncs', { query: { baseId } })
  const createTronc = (payload: any) => $fetch('/api/troncs', { method: 'POST', body: payload })
  const updateTronc = (id: number, payload: any) => $fetch(`/api/troncs/${id}`, { method: 'PUT', body: payload })
  const removeTronc = (id: number) => $fetch(`/api/troncs/${id}`, { method: 'DELETE' })
  const listTroncStudents = (id: number, query: { sortBy: 'nom' | 'prenom' | 'aleatoire'; groupByClass: boolean }) =>
    $fetch(`/api/troncs/${id}/students`, { query: { ...query, groupByClass: query.groupByClass ? 1 : 0 } })

  const getPrintPreference = (listType: ListType, targetType: TargetType, targetId: number) =>
    $fetch<{ options: Record<string, any> | null }>('/api/print/preferences', { query: { listType, targetType, targetId } })

  const generatePrintPreview = (payload: {
    listType: ListType
    targetType: TargetType
    targetId: number
    options?: Record<string, any>
  }) => $fetch<{ html: string }>('/api/print/preview', { method: 'POST', body: payload })

  return {
    listBases,
    createBase,
    listClasses,
    createClasse,
    updateClasse,
    removeClasse,
    addStudentsToClasse,
    listStudents,
    updateStudent,
    removeStudent,
    swapStudent,
    listTroncs,
    createTronc,
    updateTronc,
    removeTronc,
    listTroncStudents,
    searchStudents,
    getStats: (baseId?: number) => $fetch('/api/stats', { query: { baseId } }),
    getPrintPreference,
    generatePrintPreview,
  }
}
