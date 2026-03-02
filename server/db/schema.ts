import { relations } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const bases = sqliteTable('Bases', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  description: text('description').notNull().unique(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
})

export const classes = sqliteTable('Classes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  description: text('description').notNull(),
  niveau: text('niveau').notNull(),
  filiere: text('filiere').notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
  baseId: integer('baseId').references(() => bases.id),
})

export const etudiants = sqliteTable('Etudiants', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nom: text('nom').notNull(),
  prenom: text('prenom').notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
  classeId: integer('classeId').references(() => classes.id),
})

export const troncCommuns = sqliteTable('TroncCommuns', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  description: text('description').notNull(),
  niveau: text('niveau').notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
  baseId: integer('baseId').references(() => bases.id),
})

export const troncCommunClasses = sqliteTable('TroncCommunClasses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
  troncCommunId: integer('troncCommunId').references(() => troncCommuns.id),
  classeId: integer('classeId').references(() => classes.id),
})

export const printPreferences = sqliteTable('PrintPreferences', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  listType: text('listType').notNull(),
  targetType: text('targetType').notNull(),
  targetId: integer('targetId').notNull(),
  options: text('options', { mode: 'json' }).notNull(),
  createdAt: text('createdAt').notNull(),
  updatedAt: text('updatedAt').notNull(),
})

export const basesRelations = relations(bases, ({ many }) => ({
  classes: many(classes),
  troncs: many(troncCommuns),
}))

export const classesRelations = relations(classes, ({ one, many }) => ({
  base: one(bases, {
    fields: [classes.baseId],
    references: [bases.id],
  }),
  etudiants: many(etudiants),
  troncLinks: many(troncCommunClasses),
}))

export const etudiantsRelations = relations(etudiants, ({ one }) => ({
  classe: one(classes, {
    fields: [etudiants.classeId],
    references: [classes.id],
  }),
}))

export const troncCommunsRelations = relations(troncCommuns, ({ one, many }) => ({
  base: one(bases, {
    fields: [troncCommuns.baseId],
    references: [bases.id],
  }),
  classLinks: many(troncCommunClasses),
}))

export const troncCommunClassesRelations = relations(troncCommunClasses, ({ one }) => ({
  tronc: one(troncCommuns, {
    fields: [troncCommunClasses.troncCommunId],
    references: [troncCommuns.id],
  }),
  classe: one(classes, {
    fields: [troncCommunClasses.classeId],
    references: [classes.id],
  }),
}))
