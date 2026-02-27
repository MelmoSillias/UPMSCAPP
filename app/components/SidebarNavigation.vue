<script setup lang="ts">
const props = defineProps<{
  classes: any[]
  troncs: any[]
  activeSelection: { type: 'classe' | 'tronc'; id: number } | null
}>()

const emit = defineEmits<{
  select: [payload: { type: 'classe' | 'tronc'; id: number }]
}>()

const levels = ['L1', 'L2', 'L3', 'M1', 'M2']

const classesByLevel = computed(() => {
  const grouped: Record<string, any[]> = {}
  for (const level of levels) grouped[level] = []
  for (const classe of props.classes) grouped[classe.niveau]?.push(classe)
  return grouped
})

const troncsByLevel = computed(() => {
  const grouped: Record<string, any[]> = {}
  for (const level of levels) grouped[level] = []
  for (const tronc of props.troncs) grouped[tronc.niveau]?.push(tronc)
  return grouped
})
</script>

<template>
  <aside class="sidebar">
    <div v-for="level in levels" :key="level" class="mb-4">
      <h4 class="mb-2">{{ level }}</h4>
      <div class="flex flex-col gap-1">
        <UButton
          v-for="classe in classesByLevel[level]"
          :key="`c-${classe.id}`"
          :label="classe.description"
          :variant="activeSelection?.type === 'classe' && activeSelection.id === classe.id ? 'solid' : 'soft'"
          class="justify-start"
          @click="emit('select', { type: 'classe', id: classe.id })"
        />
      </div>

      <div v-if="troncsByLevel[level]?.length" class="mt-2">
        <small>Tronc commun</small>
        <div class="flex flex-col gap-1 mt-1">
          <UButton
            v-for="tronc in troncsByLevel[level]"
            :key="`t-${tronc.id}`"
            :label="tronc.description"
            :variant="activeSelection?.type === 'tronc' && activeSelection.id === tronc.id ? 'solid' : 'soft'"
            class="justify-start"
            @click="emit('select', { type: 'tronc', id: tronc.id })"
          />
        </div>
      </div>
    </div>
  </aside>
</template>
