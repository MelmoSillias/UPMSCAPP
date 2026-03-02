<script setup lang="ts">
const props = defineProps<{
  bases: any[]
  activeBaseId: number | null
  printType: 'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee'
}>()

const emit = defineEmits<{
  changeBase: [value: number]
  addBase: []
  addClasse: []
  addStudents: []
  addTronc: []
  showStats: []
  openSearch: []
  print: [type: 'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee']
}>()

const baseItems = computed(() => props.bases.map((base) => ({ label: base.description, value: base.id })))

const activeBaseModel = computed({
  get: () => props.activeBaseId,
  set: (value: number | null) => {
    if (value !== null && value !== undefined) emit('changeBase', Number(value))
  },
})

const printTypeModel = ref(props.printType)
watch(() => props.printType, (value) => (printTypeModel.value = value))

const printTypeItems = [
  { label: 'Liste de présence', value: 'presence' },
  { label: 'Relevé de notes', value: 'notes' },
  { label: 'Liste d\'examens', value: 'examens' },
  { label: 'Liste d\'émargement', value: 'emargement' },
  { label: 'Liste personnalisée', value: 'personnalisee' },
]

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

function toggleTheme() {
  colorMode.preference = isDark.value ? 'light' : 'dark'
}
</script>

<template>
  <UCard class="mb-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex flex-wrap gap-3 items-center">
      <div class="flex items-center gap-2">
        <USelect
          v-model="activeBaseModel"
          :items="baseItems"
          value-key="value"
          label-key="label"
          placeholder="Choisir une base"
          class="min-w-[220px]"
        />
        <UButton icon="i-lucide-plus" @click="emit('addBase')" />
      </div>

      <UButton label="Ajouter classe" icon="i-lucide-plus" variant="soft" @click="emit('addClasse')" :disabled="!activeBaseId" />
      <UButton label="Ajouter étudiants" icon="i-lucide-plus" variant="soft" @click="emit('addStudents')" :disabled="!activeBaseId" />
      <UButton label="Ajouter tronc" icon="i-lucide-plus" variant="soft" @click="emit('addTronc')" :disabled="!activeBaseId" />
      <UButton label="Stats" icon="i-lucide-bar-chart-2" variant="soft" @click="emit('showStats')" :disabled="!activeBaseId" />
    </div>

    <div class="flex gap-2 items-center">
      <ClientOnly>
        <UButton
          :icon="isDark ? 'i-lucide-sun' : 'i-lucide-moon'"
          :label="isDark ? 'Clair' : 'Sombre'"
          variant="soft"
          @click="toggleTheme"
        />
      </ClientOnly>
        <UButton label="Rechercher" icon="i-lucide-search" variant="soft" @click="emit('openSearch')" />
      <USelect
        v-model="printTypeModel"
        :items="printTypeItems"
        value-key="value"
        label-key="label"
        class="min-w-[220px]"
      />
      <UButton label="Imprimer" icon="i-lucide-printer" @click="emit('print', printTypeModel as any)" />
    </div>
    </div>
  </UCard>
</template>
