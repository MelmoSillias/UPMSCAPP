<script setup lang="ts">
const props = defineProps<{
  students: any[]
  title: string
  loading: boolean
  isTronc: boolean
  troncClasses?: any[]
  sortBy: 'nom' | 'prenom' | 'aleatoire'
  groupByClass: boolean
}>()

const emit = defineEmits<{
  sortChange: [value: 'nom' | 'prenom' | 'aleatoire']
  groupChange: [value: boolean]
  rename: [student: any]
  remove: [student: any]
  swap: [student: any]
  editClasse: []
  removeClasse: []
  editTronc: []
  removeTronc: []
 }>()

const sortOptions = [
  { label: 'Nom', value: 'nom' },
  { label: 'Prénom', value: 'prenom' },
  { label: 'Aléatoire', value: 'aleatoire' },
]

const tableColumns = computed(() => {
  const columns: any[] = [
    { accessorKey: 'nom', header: 'Nom' },
    { accessorKey: 'prenom', header: 'Prénom' },
  ]

  if (props.isTronc) {
    columns.push({ accessorKey: 'classe.description', header: 'Classe' })
  }

  columns.push({ id: 'actions', accessorKey: 'id', header: 'Actions' })
  return columns
})
</script>

<template>
  <UCard>
    <template #header>
    <div class="mb-3 flex items-center justify-between gap-2">
      <h3 class="text-lg font-semibold">{{ title }}</h3>
      <div class="flex items-center gap-2">
        <div v-if="isTronc" class="flex items-center gap-2">
          <UButton
            icon="i-lucide-pen"
            label="Modifier"
            variant="soft"
            size="sm"
            @click="emit('editTronc')"
          />
          <UButton
            icon="i-lucide-trash"
            label="Supprimer"
            color="error"
            variant="soft"
            size="sm"
            @click="emit('removeTronc')"
          />
        </div>

        <div v-else class="flex items-center gap-2">
          <UButton
            icon="i-lucide-pen"
            label="Modifier"
            variant="soft"
            size="sm"
            @click="emit('editClasse')"
          />
          <UButton
            icon="i-lucide-trash"
            label="Supprimer"
            color="error"
            variant="soft"
            size="sm"
            @click="emit('removeClasse')"
          />
        </div>
      </div>
    </div>
    </template>

    <div class="mb-3 flex flex-col gap-2">
      <div class="text-sm">
        Total étudiants : <strong>{{ students.length }}</strong>
      </div>
      <div v-if="isTronc && (troncClasses?.length || 0)" class="flex flex-wrap gap-2 items-center">
        <span class="text-sm">Classes :</span>
        <UBadge
          v-for="classe in troncClasses"
          :key="`tc-${classe.id}`"
          :label="classe.description"
          variant="subtle"
        />
      </div>
    </div>

    <div class="flex gap-2 mb-3 items-center flex-wrap">
      <span>Trier par :</span>
      <USelect
        :model-value="sortBy"
        :items="sortOptions"
        value-key="value"
        label-key="label"
        class="min-w-[180px]"
        @update:model-value="(value: any) => emit('sortChange', value as any)"
      />
      <div v-if="isTronc" class="flex items-center gap-2">
        <UCheckbox
          :model-value="groupByClass"
          label="Regrouper par classe"
          @update:model-value="(value: any) => emit('groupChange', Boolean(value))"
        />
      </div>
    </div>

    <UTable :data="students" :columns="tableColumns" :loading="loading" empty="Aucun étudiant">
      <template #classe.description-cell="{ row }">
        {{ row.original?.classe?.description || '-' }}
      </template>

      <template #actions-cell="{ row }">
        <div class="flex gap-2">
          <UButton icon="i-lucide-pen" color="secondary" size="xs" @click="emit('rename', row.original)" />
          <UButton icon="i-lucide-refresh-ccw" variant="soft" color="info" size="xs" @click="emit('swap', row.original)" />
          <UButton icon="i-lucide-trash" variant="soft" color="error" size="xs" @click="emit('remove', row.original)" />
        </div>
      </template>
    </UTable>
  </UCard>
</template>
