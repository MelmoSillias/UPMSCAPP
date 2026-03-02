<script setup lang="ts">
const api = useSchoolApi()

const bases = ref<any[]>([])
const classes = ref<any[]>([])
const troncs = ref<any[]>([])
const students = ref<any[]>([])

const loading = ref(false)
const baseReloading = ref(false)
const activeBaseId = ref<number | null>(null)
const activeSelection = ref<{ type: 'classe' | 'tronc'; id: number } | null>(null)

const printType = ref<'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee'>('presence')
const sortBy = ref<'nom' | 'prenom' | 'aleatoire'>('nom')
const groupByClass = ref(false)
const printOptionsDialogVisible = ref(false)
const statsDialogVisible = ref(false)

// Search modal
const searchDialogVisible = ref(false)
const searchQuery = ref('')
const searchResults = ref<any[]>([])
const searchLoading = ref(false)

let _searchTimer: any = null

async function doSearch(q: string) {
  const value = String(q || '').trim()
  if (value.length < 2) {
    searchResults.value = []
    return
  }
  searchLoading.value = true
  try {
    // include baseId to limit results to current base if set
    const res = await api.searchStudents(value)
    searchResults.value = Array.isArray(res) ? res : []
  } finally {
    searchLoading.value = false
  }
}

watch(searchQuery, (val) => {
  if (_searchTimer) clearTimeout(_searchTimer)
  _searchTimer = setTimeout(() => doSearch(String(val || '')), 300)
})

function goToStudentClass(student: any) {
  if (!student?.classe?.id) return
  // if classe has baseId, set active base
  if (student.classe.baseId) activeBaseId.value = Number(student.classe.baseId)
  activeSelection.value = { type: 'classe', id: Number(student.classe.id) }
  searchDialogVisible.value = false
}

const baseDialogVisible = ref(false)
const classDialogVisible = ref(false)
const addStudentsDialogVisible = ref(false)
const troncDialogVisible = ref(false)
const renameDialogVisible = ref(false)
const editClassDialogVisible = ref(false)
const editTroncDialogVisible = ref(false)
const selectedTroncClasses = ref<any[]>([])

const weekDays = [
  { code: 1, letter: 'L', label: 'Lundi' },
  { code: 2, letter: 'M', label: 'Mardi' },
  { code: 3, letter: 'M', label: 'Mercredi' },
  { code: 4, letter: 'J', label: 'Jeudi' },
  { code: 5, letter: 'V', label: 'Vendredi' },
  { code: 6, letter: 'S', label: 'Samedi' },
  { code: 7, letter: 'D', label: 'Dimanche' },
]

const levelOptions = ['L1', 'L2', 'L3', 'M1', 'M2']
const nameFormatOptions = [
  { label: 'nom prénom', value: 'nom_prenom' },
  { label: 'prénom nom', value: 'prenom_nom' },
]
const monthsCountOptions = [
  { label: '1 mois', value: 1 },
  { label: '2 mois', value: 2 },
]
const printSortOptions = [
  { label: 'Nom', value: 'nom' },
  { label: 'Prénom', value: 'prenom' },
  { label: 'Aléatoire', value: 'aleatoire' },
]

const printOptionsForms = reactive({
  presence: {
    startMonth: null as Date | null,
    monthsCount: 2 as 1 | 2,
    dateFilter: '',
    dayCodes: [1, 2, 3, 4, 5] as number[],
    sortBy: 'nom' as 'nom' | 'prenom' | 'aleatoire',
    groupByClass: false,
  },
  notes: {
    noteColumns: 'CC,Projet,Examen',
  },
  examens: {
    sortBy: 'nom' as 'nom' | 'prenom' | 'aleatoire',
    groupByClass: false,
  },
  emargement: {
    sortBy: 'nom' as 'nom' | 'prenom' | 'aleatoire',
    groupByClass: false,
  },
  personnalisee: {
    columns: ['nom', 'prenom'] as string[],
    sortBy: 'nom' as 'nom' | 'prenom' | 'aleatoire',
    groupByClass: false,
  },
})

const baseForm = reactive({ description: '' })
const classForm = reactive({
  description: '',
  niveau: 'L1',
  filiere: '',
  studentsText: '',
  nameFormat: 'nom_prenom',
})
const addStudentsForm = reactive({
  classeId: null as number | null,
  studentsText: '',
  nameFormat: 'nom_prenom',
})
const troncForm = reactive({
  description: '',
  niveau: 'L1',
  classIds: [] as number[],
})
const renameForm = reactive({ id: 0, nom: '', prenom: '' })
const editClassForm = reactive({ id: 0, description: '', niveau: 'L1', filiere: '' })
const editTroncForm = reactive({ id: 0, description: '', niveau: 'L1', classIds: [] as number[] })

const classesOptions = computed(() => classes.value.map((classe) => ({ label: classe.description, value: classe.id })))
const troncClassesOptions = computed(() =>
  classes.value
    .filter((item) => item.niveau === troncForm.niveau)
    .map((classe) => ({ label: classe.description, value: classe.id })),
)
const editTroncClassesOptions = computed(() =>
  classes.value
    .filter((item) => item.niveau === editTroncForm.niveau)
    .map((classe) => ({ label: classe.description, value: classe.id })),
)
const dayCodeOptions = computed(() => weekDays.map((day) => ({ label: `${day.letter} - ${day.label}`, value: String(day.code) })))
const presenceDayCodeModel = computed<string[]>({
  get: () => printOptionsForms.presence.dayCodes.map((value) => String(value)),
  set: (values) => {
    printOptionsForms.presence.dayCodes = values.map((value) => Number(value)).filter((value) => value >= 1 && value <= 7)
  },
})

const statsByLevelColumns = [
  { accessorKey: 'niveau', header: 'Niveau' },
  { accessorKey: 'count', header: 'Étudiants' },
]

const statsByClassColumns = [
  { accessorKey: 'description', header: 'Classe' },
  { accessorKey: 'niveau', header: 'Niveau' },
  { accessorKey: 'count', header: 'Étudiants' },
]

const statsByTroncColumns = [
  { accessorKey: 'description', header: 'Tronc' },
  { accessorKey: 'niveau', header: 'Niveau' },
  { accessorKey: 'classTotal', header: 'Nb classes' },
  { accessorKey: 'count', header: 'Étudiants' },
]

const stats = computed(() => {
  const classCountById = new Map<number, number>()
  for (const classe of classes.value) {
    classCountById.set(Number(classe.id), Array.isArray(classe.etudiants) ? classe.etudiants.length : 0)
  }

  const totalStudents = Array.from(classCountById.values()).reduce((sum, value) => sum + value, 0)

  const byLevel = ['L1', 'L2', 'L3', 'M1', 'M2'].map((niveau) => {
    const classesOfLevel = classes.value.filter((classe) => classe.niveau === niveau)
    const count = classesOfLevel.reduce((sum, classe) => sum + (classCountById.get(Number(classe.id)) || 0), 0)
    return { niveau, count }
  })

  const byClass = classes.value
    .map((classe) => ({
      id: classe.id,
      description: classe.description,
      niveau: classe.niveau,
      count: classCountById.get(Number(classe.id)) || 0,
    }))
    .sort((a, b) => a.description.localeCompare(b.description, 'fr', { sensitivity: 'base' }))

  const byTronc = troncs.value
    .map((tronc) => {
      const troncClasses = Array.isArray(tronc.classes) ? tronc.classes : []
      const count = troncClasses.reduce((sum: number, classe: any) => sum + (classCountById.get(Number(classe.id)) || 0), 0)
      return {
        id: tronc.id,
        description: tronc.description,
        niveau: tronc.niveau,
        classTotal: troncClasses.length,
        count,
      }
    })
    .sort((a, b) => a.description.localeCompare(b.description, 'fr', { sensitivity: 'base' }))

  return {
    totalStudents,
    byLevel,
    byClass,
    byTronc,
  }
})

const statsFromApi = ref({ totalStudents: 0, byLevel: [], byClass: [], byTronc: [] } as any)

watch(statsDialogVisible, async (open) => {
  if (!open) return
  try {
    const res = await api.getStats(activeBaseId.value || undefined)
    statsFromApi.value = res || { totalStudents: 0, byLevel: [], byClass: [], byTronc: [] }
  } catch (err) {
    statsFromApi.value = { totalStudents: 0, byLevel: [], byClass: [], byTronc: [] }
  }
})

const activeTitle = computed(() => {
  if (!activeSelection.value) return 'Sélectionnez une classe ou un tronc commun'
  const list = activeSelection.value.type === 'classe' ? classes.value : troncs.value
  const found = list.find((item) => item.id === activeSelection.value?.id)
  return found?.description || 'Sélection'
})

async function loadBases() {
  bases.value = await api.listBases() as any[]
  if (!activeBaseId.value && bases.value.length) {
    activeBaseId.value = bases.value[0].id
  }
}

async function loadBaseData() {
  baseReloading.value = true
  if (!activeBaseId.value) {
    classes.value = []
    troncs.value = []
    students.value = []
    baseReloading.value = false
    return
  }

  try {
    const [loadedClasses, loadedTroncs] = await Promise.all([
      api.listClasses(activeBaseId.value),
      api.listTroncs(activeBaseId.value),
    ])

    classes.value = loadedClasses as any[]
    troncs.value = loadedTroncs as any[]

    if (activeSelection.value) {
      const selectedInClasses = classes.value.some((item) => item.id === activeSelection.value?.id)
      const selectedInTroncs = troncs.value.some((item) => item.id === activeSelection.value?.id)
      if (activeSelection.value.type === 'classe' && !selectedInClasses) {
        activeSelection.value = classes.value.length
          ? { type: 'classe', id: classes.value[0].id }
          : troncs.value.length
            ? { type: 'tronc', id: troncs.value[0].id }
            : null
      }
      if (activeSelection.value?.type === 'tronc' && !selectedInTroncs) {
        activeSelection.value = classes.value.length
          ? { type: 'classe', id: classes.value[0].id }
          : troncs.value.length
            ? { type: 'tronc', id: troncs.value[0].id }
            : null
      }
    }

    if (!activeSelection.value && classes.value.length) {
      activeSelection.value = { type: 'classe', id: classes.value[0].id }
    }

    await loadStudentsForSelection()
  } finally {
    baseReloading.value = false
  }
}

async function loadStudentsForSelection() {
  if (!activeSelection.value) {
    students.value = []
    return
  }

  loading.value = true
  try {
    if (activeSelection.value.type === 'classe') {
      students.value = await api.listStudents(activeSelection.value.id, sortBy.value) as any[]
      return
    }

    const data = await api.listTroncStudents(activeSelection.value.id, {
      sortBy: sortBy.value,
      groupByClass: groupByClass.value,
    }) as any

    selectedTroncClasses.value = Array.isArray(data?.tronc?.classes) ? data.tronc.classes : []

    if (groupByClass.value) {
      students.value = (data.grouped || []).flatMap((entry: any) =>
        (entry.students || []).map((student: any) => ({ ...student, classe: entry.classe })),
      )
    } else {
      students.value = data.students || []
    }
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await loadBases()
  await loadBaseData()
}

async function createBase() {
  if (!baseForm.description.trim()) return
  await api.createBase({ description: baseForm.description.trim() })
  baseForm.description = ''
  baseDialogVisible.value = false
  await refreshAll()
}

async function createClasse() {
  if (!activeBaseId.value) return
  await api.createClasse({
    ...classForm,
    baseId: activeBaseId.value,
  })
  classDialogVisible.value = false
  classForm.description = ''
  classForm.filiere = ''
  classForm.studentsText = ''
  await loadBaseData()
}

async function addStudents() {
  if (!addStudentsForm.classeId || !addStudentsForm.studentsText.trim()) return
  await api.addStudentsToClasse(addStudentsForm.classeId, {
    studentsText: addStudentsForm.studentsText,
    nameFormat: addStudentsForm.nameFormat,
  })
  addStudentsDialogVisible.value = false
  addStudentsForm.studentsText = ''
  await loadStudentsForSelection()
}

function startEditTronc() {
  if (activeSelection.value?.type !== 'tronc') return
  const found = troncs.value.find((item) => Number(item.id) === Number(activeSelection.value?.id))
  if (!found) return

  editTroncForm.id = Number(found.id)
  editTroncForm.description = String(found.description || '')
  editTroncForm.niveau = String(found.niveau || 'L1')
  editTroncForm.classIds = Array.isArray(found.classes) ? found.classes.map((c: any) => Number(c.id)) : []
  editTroncDialogVisible.value = true
}

async function saveTroncEdit() {
  if (!editTroncForm.id || !editTroncForm.description.trim()) return

  await api.updateTronc(editTroncForm.id, {
    description: editTroncForm.description.trim(),
    niveau: editTroncForm.niveau,
    classIds: editTroncForm.classIds || [],
  })

  editTroncDialogVisible.value = false
  await loadBaseData()
}

async function removeActiveTronc() {
  if (activeSelection.value?.type !== 'tronc') return
  const found = troncs.value.find((item) => Number(item.id) === Number(activeSelection.value?.id))
  if (!found) return

  if (!window.confirm(`Supprimer le tronc ${found.description} ?`)) return

  await api.removeTronc(found.id)
  await loadBaseData()
}

function openAddStudentsDialog() {
  if (activeSelection.value?.type === 'classe') {
    addStudentsForm.classeId = activeSelection.value.id
  } else if (!addStudentsForm.classeId && classes.value.length) {
    addStudentsForm.classeId = classes.value[0].id
  }
  addStudentsDialogVisible.value = true
}

async function createTronc() {
  if (!activeBaseId.value) return
  await api.createTronc({
    ...troncForm,
    baseId: activeBaseId.value,
  })
  troncDialogVisible.value = false
  troncForm.description = ''
  troncForm.classIds = []
  await loadBaseData()
}

function startRename(student: any) {
  renameForm.id = student.id
  renameForm.nom = student.nom
  renameForm.prenom = student.prenom
  renameDialogVisible.value = true
}

async function saveRename() {
  await api.updateStudent(renameForm.id, {
    nom: renameForm.nom,
    prenom: renameForm.prenom,
  })
  renameDialogVisible.value = false
  await loadStudentsForSelection()
}

async function removeStudent(student: any) {
  if (!window.confirm(`Supprimer ${student.nom} ${student.prenom} ?`)) return
  await api.removeStudent(student.id)
  await loadStudentsForSelection()
}

async function swapStudent(student: any) {
  await api.swapStudent(student.id)
  await loadStudentsForSelection()
}

function startEditClasse() {
  if (activeSelection.value?.type !== 'classe') return
  const found = classes.value.find((item) => Number(item.id) === Number(activeSelection.value?.id))
  if (!found) return

  editClassForm.id = Number(found.id)
  editClassForm.description = String(found.description || '')
  editClassForm.niveau = String(found.niveau || 'L1')
  editClassForm.filiere = String(found.filiere || '')
  editClassDialogVisible.value = true
}

async function saveClasseEdit() {
  if (!editClassForm.id || !editClassForm.description.trim() || !editClassForm.filiere.trim()) return

  await api.updateClasse(editClassForm.id, {
    description: editClassForm.description.trim(),
    niveau: editClassForm.niveau,
    filiere: editClassForm.filiere.trim(),
  })

  editClassDialogVisible.value = false
  await loadBaseData()
}

async function removeActiveClasse() {
  if (activeSelection.value?.type !== 'classe') return
  const found = classes.value.find((item) => Number(item.id) === Number(activeSelection.value?.id))
  if (!found) return

  if (!window.confirm(`Supprimer la classe ${found.description} et tous ses étudiants ?`)) return

  await api.removeClasse(found.id)
  await loadBaseData()
}

async function printList(type: 'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee') {
  if (!activeSelection.value) return

  const pref = await api.getPrintPreference(type, activeSelection.value.type, activeSelection.value.id)
  const options = { ...(pref.options || {}) } as Record<string, any>

  if (type === 'presence') {
    printOptionsForms.presence.sortBy = ['nom', 'prenom', 'aleatoire'].includes(String(options.sortBy))
      ? options.sortBy
      : sortBy.value
    printOptionsForms.presence.groupByClass = Boolean(options.groupByClass)

    const monthDate = options.startMonth
      ? new Date(options.startMonth)
      : options.startDate
      ? new Date(options.startDate)
      : new Date()
    printOptionsForms.presence.startMonth = monthDate
    printOptionsForms.presence.monthsCount = Number(options.monthsCount) === 2 ? 2 : 1
    printOptionsForms.presence.dateFilter = String(options.dateFilter || '')

    if (Array.isArray(options.dayCodes) && options.dayCodes.length) {
      printOptionsForms.presence.dayCodes = options.dayCodes.map((value: any) => Number(value)).filter((value: number) => value >= 1 && value <= 7)
    } else {
      const letterMap: Record<string, number> = { L: 1, M: 2, J: 4, V: 5, S: 6, D: 7 }
      const letters = Array.isArray(options.dayLetters) ? options.dayLetters : ['L', 'M', 'J', 'V']
      printOptionsForms.presence.dayCodes = letters
        .map((letter: string) => letterMap[letter])
        .filter((value: number | undefined): value is number => Number.isInteger(value))
      if (!printOptionsForms.presence.dayCodes.length) {
        printOptionsForms.presence.dayCodes = [1, 2, 3, 4, 5]
      }
    }
  }

  if (type === 'notes') {
    printOptionsForms.notes.noteColumns = (options.noteColumns || ['CC', 'Projet', 'Examen']).join(',')
  }

  if (type === 'examens') {
    printOptionsForms.examens.sortBy = ['nom', 'prenom', 'aleatoire'].includes(String(options.sortBy))
      ? options.sortBy
      : sortBy.value
    printOptionsForms.examens.groupByClass = Boolean(options.groupByClass)
  }

  if (type === 'emargement') {
    printOptionsForms.emargement.sortBy = ['nom', 'prenom', 'aleatoire'].includes(String(options.sortBy))
      ? options.sortBy
      : sortBy.value
    printOptionsForms.emargement.groupByClass = Boolean(options.groupByClass)
  }

  if (type === 'personnalisee') {
    printOptionsForms.personnalisee.sortBy = ['nom', 'prenom', 'aleatoire'].includes(String(options.sortBy))
      ? options.sortBy
      : sortBy.value
    printOptionsForms.personnalisee.groupByClass = Boolean(options.groupByClass)

    printOptionsForms.personnalisee.columns = Array.isArray(options.columns)
      ? options.columns.map((value: any) => String(value || '').trim()).filter(Boolean)
      : ['nom', 'prenom']
    if (!printOptionsForms.personnalisee.columns.length) {
      printOptionsForms.personnalisee.columns = ['nom', 'prenom']
    }
  }

  printType.value = type
  printOptionsDialogVisible.value = true
}

async function confirmPrint() {
  if (!activeSelection.value) return

  const type = printType.value
  const options: Record<string, any> = {}

  if (type === 'presence') {
    options.sortBy = printOptionsForms.presence.sortBy
    options.groupByClass = Boolean(printOptionsForms.presence.groupByClass)

    const month = printOptionsForms.presence.startMonth || new Date()
    const startMonth = new Date(month.getFullYear(), month.getMonth(), 1)
    options.startMonth = startMonth.toISOString().slice(0, 10)
    options.monthsCount = printOptionsForms.presence.monthsCount === 2 ? 2 : 1
    options.dateFilter = String(printOptionsForms.presence.dateFilter || '').trim()

    const filterError = validatePresenceDateFilter(options.dateFilter, options.monthsCount)
    if (filterError) {
      window.alert(filterError)
      return
    }

    const dayCodes = (printOptionsForms.presence.dayCodes || [])
      .map((value) => Number(value))
      .filter((value) => value >= 1 && value <= 7)
    options.dayCodes = dayCodes.length ? dayCodes : [1, 2, 3, 4, 5]
  }

  if (type === 'notes') {
    options.noteColumns = (printOptionsForms.notes.noteColumns || 'CC,Projet,Examen')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean)
  }

  if (type === 'examens') {
    options.sortBy = printOptionsForms.examens.sortBy
    options.groupByClass = Boolean(printOptionsForms.examens.groupByClass)
  }

  if (type === 'emargement') {
    options.sortBy = printOptionsForms.emargement.sortBy
    options.groupByClass = Boolean(printOptionsForms.emargement.groupByClass)
  }

  if (type === 'personnalisee') {
    options.sortBy = printOptionsForms.personnalisee.sortBy
    options.groupByClass = Boolean(printOptionsForms.personnalisee.groupByClass)
    options.columns = printOptionsForms.personnalisee.columns
      .map((value) => value.trim())
      .filter(Boolean)
  }

  const preview = await api.generatePrintPreview({
    listType: type,
    targetType: activeSelection.value.type,
    targetId: activeSelection.value.id,
    options,
  })

  const newWindow = window.open('', '_blank')
  if (!newWindow) return
  newWindow.document.open()
  newWindow.document.write(preview.html)
  newWindow.document.close()
  printOptionsDialogVisible.value = false
}

function addCustomColumn() {
  printOptionsForms.personnalisee.columns.push('')
}

function removeCustomColumn(index: number) {
  if (printOptionsForms.personnalisee.columns.length <= 1) return
  printOptionsForms.personnalisee.columns.splice(index, 1)
}

function validatePresenceDateFilter(filterText: string, monthsCount: 1 | 2) {
  const source = String(filterText || '').trim()
  if (!source) return null

  const tokens = source.split(',').map((value) => value.trim()).filter(Boolean)
  for (const token of tokens) {
    const match = token.match(/^([12]):(\d+)(?:-(\d+))?$/)
    if (!match) {
      return `Filtre invalide: "${token}". Format attendu: 1:4, 1:8-12${monthsCount === 2 ? ', 2:15' : ''}`
    }

    const monthIndex = Number(match[1])
    if (monthIndex > monthsCount) {
      return `Filtre invalide: "${token}". Le mois ${monthIndex} n'existe pas pour une période de ${monthsCount} mois.`
    }

    const start = Number(match[2])
    const end = match[3] ? Number(match[3]) : start
    if (start < 1 || start > 31 || end < 1 || end > 31) {
      return `Filtre invalide: "${token}". Les dates doivent être entre 1 et 31.`
    }
  }

  return null
}

watch([activeBaseId, sortBy, groupByClass], async () => {
  await loadBaseData()
})

watch(activeSelection, async () => {
  if (activeSelection.value?.type !== 'tronc') {
    selectedTroncClasses.value = []
  }
  await loadStudentsForSelection()
})

onMounted(async () => {
  await refreshAll()
})
</script>

<template>
  <div class="app-shell">
    <TopBarActions
      :bases="bases"
      :active-base-id="activeBaseId"
      :print-type="printType"
      @change-base="(value) => (activeBaseId = value)"
      @add-base="baseDialogVisible = true"
      @add-classe="classDialogVisible = true"
      @add-students="openAddStudentsDialog"
      @add-tronc="troncDialogVisible = true"
      @show-stats="statsDialogVisible = true"
      @open-search="searchDialogVisible = true"
      @print="(type) => printList(type)"
    />

    <div class="content-layout relative">
      <div
        v-if="baseReloading"
        class="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-(--ui-bg)/80 backdrop-blur-[1px]"
      >
        <div class="flex items-center gap-2 text-sm">
          <UIcon name="i-lucide-loader-2" class="size-4 animate-spin" />
          <span>Rechargement des données...</span>
        </div>
      </div>

      <SidebarNavigation
        :classes="classes"
        :troncs="troncs"
        :active-selection="activeSelection"
        @select="(payload) => (activeSelection = payload)"
      />

      <StudentsTable
        :title="activeTitle"
        :students="students"
        :loading="loading"
        :is-tronc="activeSelection?.type === 'tronc'"
        :tronc-classes="selectedTroncClasses"
        :sort-by="sortBy"
        :group-by-class="groupByClass"
        @sort-change="(value) => (sortBy = value)"
        @group-change="(value) => (groupByClass = value)"
        @rename="startRename"
        @remove="removeStudent"
        @swap="swapStudent"
        @edit-classe="startEditClasse"
        @remove-classe="removeActiveClasse"
        @edit-tronc="startEditTronc"
        @remove-tronc="removeActiveTronc"
      />
    </div>

    <UModal v-model:open="baseDialogVisible" title="Nouvelle base" class="w-full max-w-md">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Nouvelle base</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="baseForm.description" placeholder="Ex: Année 2025-2026" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="baseDialogVisible = false" />
          <UButton label="Créer" @click="createBase" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="searchDialogVisible" title="Rechercher des étudiants" class="w-full max-w-5xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Rechercher des étudiants</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="searchQuery" placeholder="Tapez au moins 2 caractères pour lancer la recherche" />

          <div>
            <UTable :data="searchResults" :columns="[
              { accessorKey: 'nom', header: 'Nom' },
              { accessorKey: 'prenom', header: 'Prénom' },
              { accessorKey: 'classe.description', header: 'Classe' },
              { id: 'actions', accessorKey: 'id', header: 'Actions' }
            ]" :loading="searchLoading" empty="Aucun résultat">
              <template #classe.description-cell="{ row }">
                {{ row.original?.classe?.description || '-' }}
              </template>
              <template #actions-cell="{ row }">
                <div class="flex gap-2">
                  <UButton size="sm" variant="soft" label="Aller" @click="goToStudentClass(row.original)" />
                </div>
              </template>
            </UTable>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex items-center justify-between w-full">
          <div class="text-sm">
            Total étudiants trouvés : <strong>{{ searchResults.length }}</strong>
          </div>
          <div class="text-sm">
            Nombre de classes : <strong>{{ new Set(searchResults.map(s => s?.classe?.id)).size }}</strong>
          </div>
        </div>
      </template>
    </UModal>

    <UModal v-model:open="editTroncDialogVisible" title="Modifier tronc commun" class="w-full max-w-2xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Modifier tronc commun</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="editTroncForm.description" placeholder="Description" />
          <div class="text-sm">Niveau: <strong>{{ editTroncForm.niveau }}</strong></div>
          <USelect
            v-model="editTroncForm.classIds"
            :items="editTroncClassesOptions"
            value-key="value"
            label-key="label"
            multiple
            placeholder="Classes à associer"
          />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="editTroncDialogVisible = false" />
          <UButton label="Sauvegarder" @click="saveTroncEdit" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="classDialogVisible" title="Ajouter classe" class="w-full max-w-2xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Ajouter classe</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="classForm.description" placeholder="Description" />
          <USelect v-model="classForm.niveau" :items="levelOptions" />
          <UInput v-model="classForm.filiere" placeholder="Filière" />
          <USelect v-model="classForm.nameFormat" :items="nameFormatOptions" value-key="value" label-key="label" />
          <UTextarea v-model="classForm.studentsText" :rows="8" placeholder="Un étudiant par ligne" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="classDialogVisible = false" />
          <UButton label="Créer" @click="createClasse" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="addStudentsDialogVisible" title="Ajouter étudiants" class="w-full max-w-2xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Ajouter étudiants</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <USelect
            v-model="addStudentsForm.classeId"
            :items="classesOptions"
            value-key="value"
            label-key="label"
            placeholder="Classe"
          />
          <USelect v-model="addStudentsForm.nameFormat" :items="nameFormatOptions" value-key="value" label-key="label" />
          <UTextarea v-model="addStudentsForm.studentsText" :rows="8" placeholder="Un étudiant par ligne" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="addStudentsDialogVisible = false" />
          <UButton label="Ajouter" @click="addStudents" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="troncDialogVisible" title="Ajouter tronc commun" class="w-full max-w-2xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Ajouter tronc commun</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="troncForm.description" placeholder="Description" />
          <USelect v-model="troncForm.niveau" :items="levelOptions" />
          <USelect
            v-model="troncForm.classIds"
            :items="troncClassesOptions"
            value-key="value"
            label-key="label"
            multiple
            placeholder="Classes à regrouper"
          />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="troncDialogVisible = false" />
          <UButton label="Créer" @click="createTronc" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="renameDialogVisible" title="Renommer étudiant" class="w-full max-w-md">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Renommer étudiant</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="renameForm.nom" placeholder="Nom" />
          <UInput v-model="renameForm.prenom" placeholder="Prénom" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="renameDialogVisible = false" />
          <UButton label="Sauvegarder" @click="saveRename" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="editClassDialogVisible" title="Modifier classe" class="w-full max-w-xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Modifier classe</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <UInput v-model="editClassForm.description" placeholder="Description" />
          <USelect v-model="editClassForm.niveau" :items="levelOptions" />
          <UInput v-model="editClassForm.filiere" placeholder="Filière" />
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="editClassDialogVisible = false" />
          <UButton label="Sauvegarder" @click="saveClasseEdit" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="printOptionsDialogVisible" :title="`Options impression: ${printType}`" class="w-full max-w-2xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Options impression</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-3">
          <div v-if="printType === 'presence'" class="flex flex-col gap-3">
            <USelect
              v-model="printOptionsForms.presence.sortBy"
              :items="printSortOptions"
              value-key="value"
              label-key="label"
            />
            <UCheckbox
              v-if="activeSelection?.type === 'tronc'"
              v-model="printOptionsForms.presence.groupByClass"
              label="Regrouper par classe"
            />
            <input
              type="month"
              :value="printOptionsForms.presence.startMonth
                ? `${printOptionsForms.presence.startMonth.getFullYear()}-${String(printOptionsForms.presence.startMonth.getMonth() + 1).padStart(2, '0')}`
                : ''"
              class="h-8 rounded-md border border-(--ui-border) bg-(--ui-bg) px-3 text-sm"
              @change="(event) => {
                const value = (event.target as HTMLInputElement).value
                printOptionsForms.presence.startMonth = value ? new Date(`${value}-01`) : null
              }"
            >
            <USelect
              v-model="printOptionsForms.presence.monthsCount"
              :items="monthsCountOptions"
              value-key="value"
              label-key="label"
            />
            <UInput
              v-model="printOptionsForms.presence.dateFilter"
              placeholder="Exclure dates (ex: 1:4, 1:8-12, 2:15)"
            />
            <div class="flex flex-col gap-2">
              <label class="text-sm">Jours à afficher</label>
              <UCheckboxGroup
                v-model="presenceDayCodeModel"
                :items="dayCodeOptions"
                value-key="value"
                label-key="label"
                orientation="horizontal"
              />
            </div>
          </div>

          <div v-if="printType === 'notes'" class="flex flex-col gap-3">
            <UInput v-model="printOptionsForms.notes.noteColumns" placeholder="Colonnes (CC,Projet,Examen)" />
          </div>

          <div v-if="printType === 'personnalisee'" class="flex flex-col gap-3">
            <USelect
              v-model="printOptionsForms.personnalisee.sortBy"
              :items="printSortOptions"
              value-key="value"
              label-key="label"
            />
            <UCheckbox
              v-if="activeSelection?.type === 'tronc'"
              v-model="printOptionsForms.personnalisee.groupByClass"
              label="Regrouper par classe"
            />
            <label class="text-sm">Colonnes personnalisées</label>
            <div v-for="(column, index) in printOptionsForms.personnalisee.columns" :key="`col-${index}`" class="flex gap-2">
              <UInput v-model="printOptionsForms.personnalisee.columns[index]" placeholder="Nom de colonne (ex: nom)" class="flex-1" />
              <UButton label="-" variant="soft" @click="removeCustomColumn(index)" />
            </div>
            <div>
              <UButton label="Ajouter colonne" variant="soft" @click="addCustomColumn" />
            </div>
          </div>

          <div v-if="printType === 'examens'" class="flex flex-col gap-3">
            <USelect
              v-model="printOptionsForms.examens.sortBy"
              :items="printSortOptions"
              value-key="value"
              label-key="label"
            />
            <UCheckbox
              v-if="activeSelection?.type === 'tronc'"
              v-model="printOptionsForms.examens.groupByClass"
              label="Regrouper par classe"
            />
          </div>

          <div v-if="printType === 'emargement'" class="flex flex-col gap-3">
            <USelect
              v-model="printOptionsForms.emargement.sortBy"
              :items="printSortOptions"
              value-key="value"
              label-key="label"
            />
            <UCheckbox
              v-if="activeSelection?.type === 'tronc'"
              v-model="printOptionsForms.emargement.groupByClass"
              label="Regrouper par classe"
            />
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end gap-2 w-full">
          <UButton label="Annuler" variant="soft" @click="printOptionsDialogVisible = false" />
          <UButton label="Générer aperçu" icon="i-lucide-printer" @click="confirmPrint" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="statsDialogVisible" title="Statistiques" class="w-full max-w-5xl">
      <template #description>
        <span style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Statistiques</span>
      </template>
      <template #body>
        <div class="flex flex-col gap-4">
          <div>
            <strong>Total étudiants :</strong> {{ statsFromApi.totalStudents }}
          </div>

          <div>
            <h4 class="mb-2">Par niveau</h4>
            <UTable :data="statsFromApi.byLevel" :columns="statsByLevelColumns" />
          </div>

          <div>
            <h4 class="mb-2">Par classe</h4>
            <div class="max-h-56 overflow-auto rounded-lg">
              <UTable :data="statsFromApi.byClass" :columns="statsByClassColumns" />
            </div>
          </div>

          <div>
            <h4 class="mb-2">Par tronc commun</h4>
            <div class="max-h-56 overflow-auto rounded-lg">
              <UTable :data="statsFromApi.byTronc" :columns="statsByTroncColumns" />
            </div>
          </div>
        </div>
      </template>
      <template #footer>
        <div class="flex justify-end w-full">
          <UButton label="Fermer" variant="soft" @click="statsDialogVisible = false" />
        </div>
      </template>
    </UModal>
  </div>
</template>
