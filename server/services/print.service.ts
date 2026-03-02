import dayjs from 'dayjs'
import 'dayjs/locale/fr'
import isoWeek from 'dayjs/plugin/isoWeek.js'
import { and, eq } from 'drizzle-orm'
import { db } from '../db/drizzle'
import { classes, printPreferences, troncCommuns } from '../db/schema'
import { listStudents } from './student.service'
import { listTroncStudents } from './tronc.service'

dayjs.extend(isoWeek)
dayjs.locale('fr')

type TargetType = 'classe' | 'tronc'
type ListType = 'presence' | 'notes' | 'examens' | 'emargement' | 'personnalisee'

const nowIso = () => new Date().toISOString()

function renderDocument(title: string, body: string, pageOrientation: 'portrait' | 'landscape' = 'portrait', extraStyles = '') {
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8" /><title>${title}</title>
  <style>
    @media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body {
    background: white;
  }
}
  @page { size: A4 ${pageOrientation}; margin: 20px; }
  body { font-family:  "Times New Roman", Times, serif; margin: 20px; }
  h1,h2,h3,p { margin: 0; } 
  .header { text-align:center; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #777; padding: 4px 6px; }
  th { background: #f3f3f3; }

  .left { text-align: left; }
  .center { text-align: center; }
  ${extraStyles}
  </style></head><body>
  <h1 class="header">${title}</h1>
  ${body}
  
  <script>
  (function () {
    const triggerPrint = () => setTimeout(() => window.print(), 180)
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(triggerPrint)
      return
    }
    if (document.readyState === 'complete') {
      triggerPrint()
      return
    }
    window.addEventListener('load', triggerPrint, { once: true })
  })()
  </script></body></html>`
}

async function getTarget(targetType: TargetType, targetId: number) {
  if (targetType === 'classe') {
    const classe = await db.query.classes.findFirst({ where: eq(classes.id, targetId) })
    return { label: classe?.description || 'Classe' }
  }

  const tronc = await db.query.troncCommuns.findFirst({ where: eq(troncCommuns.id, targetId) })
  return { label: tronc?.description || 'Tronc commun' }
}

async function getStudents(targetType: TargetType, targetId: number, sortBy: 'nom' | 'prenom' | 'aleatoire' = 'nom') {
  if (targetType === 'classe') {
    return listStudents({ classeId: targetId, sortBy })
  }

  const data = await listTroncStudents(targetId, { sortBy })
  return data?.students || []
}

function parseDateFilter(filterText: string | undefined, monthsCount: 1 | 2) {
  const source = String(filterText || '').trim()
  if (!source) return null

  const excludedByMonth = new Map<number, Set<number>>()
  const tokens = source.split(',').map((value) => value.trim()).filter(Boolean)

  for (const token of tokens) {
    const match = token.match(/^([12]):(\d+)(?:-(\d+))?$/)
    if (!match) {
      continue
    }

    const monthIndex = Number(match[1])
    if (monthIndex > monthsCount) {
      continue
    }

    const start = Number(match[2])
    const end = match[3] ? Number(match[3]) : start
    const min = Math.max(1, Math.min(start, end))
    const max = Math.min(31, Math.max(start, end))

    if (!excludedByMonth.has(monthIndex)) {
      excludedByMonth.set(monthIndex, new Set<number>())
    }

    const target = excludedByMonth.get(monthIndex)
    if (!target) continue

    for (let value = min; value <= max; value += 1) {
      target.add(value)
    }
  }

  return excludedByMonth.size ? excludedByMonth : null
}

function monthDays(startMonth: string, monthsCount: number, dayCodes: number[], dateFilter?: string) {
  const firstMonth = dayjs(startMonth).startOf('month')
  const safeMonthsCount: 1 | 2 = monthsCount === 2 ? 2 : 1
  const months: dayjs.Dayjs[] = []
  let cursor = firstMonth.startOf('month')
  for (let i = 0; i < safeMonthsCount; i += 1) {
    months.push(cursor)
    cursor = cursor.add(1, 'month')
  }

  const allowed = dayCodes.filter((code) => code >= 1 && code <= 7)
  const excludedDateNumbersByMonth = parseDateFilter(dateFilter, safeMonthsCount)
  const letters = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

  return months.map((month, index) => {
    const days = [] as Array<{ letter: string; date: number; week: number; isoDay: number }>
    const monthExclusions = excludedDateNumbersByMonth?.get(index + 1)
    for (let i = 0; i < month.daysInMonth(); i += 1) {
      const d = month.date(i + 1)
      if (allowed.includes(d.isoWeekday())) {
        if (monthExclusions?.has(d.date())) {
          continue
        }
        days.push({
          letter: letters[d.isoWeekday() - 1] || '',
          date: d.date(),
          week: d.isoWeek(),
          isoDay: d.isoWeekday(),
        })
      }
    }
    const weekBlocks: Array<{ label: string; colspan: number }> = []
    for (const day of days) {
      const last = weekBlocks[weekBlocks.length - 1]
      if (!last || last.label !== `${day.week}`) {
        weekBlocks.push({ label: `${day.week}`, colspan: 1 })
      } else {
        last.colspan += 1
      }
    }
    return { title: month.format('MMMM YYYY'), days, weekBlocks }
  }).filter((month) => month.days.length > 0)
}

function renderPresence(
  label: string,
  students: any[],
  options: any,
  sections?: Array<{ label: string; students: any[] }>,
) {
  const dayCodes = Array.isArray(options.dayCodes)
    ? options.dayCodes.map((value: any) => Number(value)).filter((value: number) => value >= 1 && value <= 7)
    : [1, 2, 3, 4, 5]
  const safeDayCodes = dayCodes.length ? dayCodes : [1, 2, 3, 4, 5]
  const startMonth = options.startMonth || options.startDate || dayjs().format('YYYY-MM-01')
  const monthsCount = Number(options.monthsCount) === 2 ? 2 : 1
  const months = monthDays(startMonth, monthsCount, safeDayCodes, options.dateFilter)
  const allDays = months.flatMap((m) => m.days)
  const weekHeaders = months.flatMap((month) => month.weekBlocks)

  const styles = `
  @media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  body {
    background: white;
  }
}
  .presence-table { border-collapse: collapse; font-family: "Times New Roman", Times, serif; width: 100%; }
  .presence-table td, .presence-table th { border: 1.5px solid #363636; padding: 6px 10px; text-align: center; font-size: 0.95rem; }
  .mois-header { background: #92d050; font-weight: bold; font-size: 1.1rem; }
  .semaine { background: #f5f5f5; font-weight: bold; }
  .jour-header { background: #bbdefb; width: 35px; }
  .date { font-size: 0.85rem; color: #444; }
  .nom { text-align: left; padding-left: 12px; min-width: 220px; background: #fafafa; font-size: 14px; font-weight: bold; }
  .prenom { text-align: left; padding-left: 12px; min-width: 220px; background: #fafafa; font-size: 14px;  font-weight: bold; }
  .checkbox { width: 35px; background: #fff; }
  .fullrow { background: #fa772b; height: 8px; padding: 0; font-weight: bold; text-align: left; padding-left: 12px; }
  .nameheader { background: #cfd8dc; font-weight: bold; text-transform: lowercase; }
  `

  const safeSections = sections?.length
    ? sections
    : [{ label, students }]

  return renderDocument( 
    `Liste de présence - ${label}`,
    `<table class="presence-table">
      <tr>
        <td rowspan="4" colspan="2">
          <div style="padding: 10px; text-align: left;">
            <h4>Nom du professeur :</h4>
            <h4>Matière :</h4>
          </div>
        </td>
        ${months.map((month) => `<td colspan="${month.days.length}" class="mois-header">${month.title}</td>`).join('')}
      </tr>
      <tr>
        ${weekHeaders.map((week) => `<td colspan="${week.colspan}" class="semaine">${week.label}</td>`).join('')}
      </tr>
      <tr>
        ${allDays.map((day) => `<td class="jour-header">${day.letter}</td>`).join('')}
      </tr>
      <tr>
        ${allDays.map((day) => `<td class="date">${day.date}</td>`).join('')}
      </tr>
      ${safeSections
        .map(
          (section) => `
      <tr>
        <td class="nameheader">nom</td>
        <td class="nameheader">prénom</td>
        <td colspan="${Math.max(allDays.length, 1)}" class="fullrow">${section.label}</td>
      </tr>
      ${section.students
        .map(
          (student) => `<tr>
            <td class="nom">${student.nom}</td>
            <td class="prenom">${student.prenom}</td>
            ${allDays.map(() => '<td class="checkbox"></td>').join('')}
          </tr>`,
        )
        .join('')}`,
        )
        .join('')}
    </table>`,
    'landscape',
    styles,
  )
}

function renderSimpleTable(title: string, label: string, headers: string[], rows: string[][], subheader?: string) {
  const styles = `
  @media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
    body {
      background: white;
    }  
      .center { text-align: center; } 
      body { font-family:  "Times New Roman", Times, serif; margin: 20px; }
      h1,h2,h3,p { margin: 0; }
      p { font-size : 14 px }
      .header { text-align:center; margin-bottom: 12px; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1.5px solid #777; padding: 4px 6px; font-size: 14px; font-weight: bold; }
      th { background: #f3f3f3; }
  }
  `
  return renderDocument(
    ` `,
    `<div class="header">
      <div class="logo" style="text-align: center; margin-bottom: 12px;">
          <img src="upmsc.png" alt="UPMSC Logo" width="400">
      </div>
      <h2 style="text-align: center; margin-bottom: 12px;">${title}</h2>
      ${subheader || ''}
    </div>
    <table>
      <thead>
        <tr>
          <td colspan="${2}" style="background: #0d47a1; color: #fff; font-weight: bold; font-size: 1.1rem; text-align: center;">
            ${label}
          </td>
        </tr>
        <tr>
          ${headers.map((header) => `<th>${header}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${rows.map((row) => `<tr>${row.map((cell, i) => `<td class="${i < 2 ? 'left' : 'center'}">${cell}</td>`).join('')}</tr>`).join('')}
      </tbody>
    </table>`,
    'portrait',
    styles
  )
}

function renderSectionsTables(
  title: string,
  sections: Array<{ label: string; students: any[] }>,
  headers: string[],
  rowsMapper: (students: any[]) => string[][],
  subheader?: string,
) {
  const styles = `
  @media print {
  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
    body {
      background: white;
    }
      .center { text-align: center; }
      body { font-family:  "Times New Roman", Times, serif; margin: 20px; }
      h1,h2,h3,p { margin: 0; }
      p { font-size : 18 px }
      .header { text-align:center; margin-bottom: 12px; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 0px; }
      th, td { border: 1.5px solid #777; padding: 4px 6px; font-size: 16px; font-weight: bold; }
      th { background: #f3f3f3; }
      .section-label { background: #0d47a1; color: #fff; font-weight: bold; font-size: 1.0rem; text-align: left; padding-left: 8px; }
      .section-separator { height: 0px; }
  }
  `

  // Build a single table containing all sections so column widths are uniform
  const body = `
    <div class="header">
      <div class="logo" style="text-align: center; margin-bottom: 15px;">
          <img src="upmsc.png" alt="UPMSC Logo" width="400">
      </div>
      <h2 style="text-align: center; margin-bottom: 12px;">${title}</h2>
      ${subheader || ''}
    </div>
    <table>
      ${sections
        .map((section) => {
          const rows = rowsMapper(section.students)
          return `
        <tbody>
           
          <tr><td colspan="2" class="section-label">${section.label}</td></tr>
          <tr>${headers.map((header) => `<th>${header}</th>`).join('')}</tr>
          ${rows.map((row) => `<tr>${row.map((cell, i) => `<td class="${i < 2 ? 'left' : 'center'}">${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>`
        })
        .join('')}
    </table>
  `

  return renderDocument(` `, body, 'portrait', styles)
}

export async function getPrintPreference(listType: ListType, targetType: TargetType, targetId: number) {
  const found = await db.query.printPreferences.findFirst({
    where: and(
      eq(printPreferences.listType, listType),
      eq(printPreferences.targetType, targetType),
      eq(printPreferences.targetId, targetId),
    ),
  })

  return found?.options || null
}

export async function savePrintPreference(listType: ListType, targetType: TargetType, targetId: number, options: Record<string, any>) {
  const found = await db.query.printPreferences.findFirst({
    where: and(
      eq(printPreferences.listType, listType),
      eq(printPreferences.targetType, targetType),
      eq(printPreferences.targetId, targetId),
    ),
  })

  if (!found) {
    const [created] = await db.insert(printPreferences).values({
      listType,
      targetType,
      targetId,
      options,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }).returning()
    return created
  }

  const [updated] = await db.update(printPreferences)
    .set({
      options,
      updatedAt: nowIso(),
    })
    .where(eq(printPreferences.id, found.id))
    .returning()

  return updated
}

export async function generatePrintableHtml(payload: {
  listType: ListType
  targetType: TargetType
  targetId: number
  options?: Record<string, any>
}) {
  const { listType, targetType, targetId, options = {} } = payload
  const shouldGroupByClass = targetType === 'tronc' && Boolean(options.groupByClass)
  const safeSortBy: 'nom' | 'prenom' | 'aleatoire' = ['nom', 'prenom', 'aleatoire'].includes(String(options.sortBy))
    ? options.sortBy
    : 'nom'
  const target = await getTarget(targetType, targetId)
  const students = await getStudents(targetType, targetId, safeSortBy)

  await savePrintPreference(listType, targetType, targetId, options)

  if (listType === 'presence') {
    if (shouldGroupByClass) {
      const grouped = await listTroncStudents(targetId, {
        sortBy: safeSortBy,
        groupByClass: true,
      })

      const sections = (grouped?.grouped || [])
        .map((entry: any) => ({
          label: entry?.classe?.description || 'Classe',
          students: entry?.students || [],
        }))
        .filter((entry: any) => Array.isArray(entry.students) && entry.students.length > 0)

      return renderPresence(target.label, students, options, sections)
    }

    return renderPresence(target.label, students, options)
  }

  if (listType === 'notes') {
    const noteColumns = options.noteColumns || ['CC', 'Projet', 'Examen']
     const subheader = `<div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px;">
            <p style="text-align: left;"><strong>Professeur:</strong> </p>
            <p style="text-align: left;"><strong>Signature:</strong> </p>
            <p style="text-align: left;"><strong>Matière:</strong> </p>
        </div>` 
    if (shouldGroupByClass) {
      const grouped = await listTroncStudents(targetId, {
        sortBy: safeSortBy,
        groupByClass: true,
      })

      const sections = (grouped?.grouped || [])
        .map((entry: any) => ({
          label: entry?.classe?.description || 'Classe',
          students: entry?.students || [],
        }))
        .filter((entry: any) => Array.isArray(entry.students) && entry.students.length > 0)

      return renderSectionsTables(
        'Relevé de notes',
        sections,
        ['Nom', 'Prénom', ...noteColumns],
        (studentsInSection) => studentsInSection.map((s: any) => [s.nom, s.prenom, ...noteColumns.map(() => '')]),
        subheader,
      )
    }

    return renderSimpleTable(
      'Relevé de notes',
      target.label,
      ['Nom', 'Prénom', ...noteColumns],
      students.map((s) => [s.nom, s.prenom, ...noteColumns.map(() => '')]),
      subheader
    )
  }

  if (listType === 'examens') {
    const subheader = `
      <div style="
        display: grid;
        grid-template-columns: 1fr 2fr;
        border: 1px solid #000;
        font-size: 18px;
        margin-bottom: 16px;
      ">
        <div style="padding: 10px; border-right: 1px solid #000; font-weight: bold;">
          <p style="text-align: left;"><strong>Classe/Tronc:</strong> ${target.label}</p>
          <p style="text-align: left;"><strong>Salle:</strong> </p>
        </div>
        <div style="padding: 10px; font-weight: bold;">
          <p style="text-align: left;"><strong>Matière:</strong> </p>
          <p style="text-align: left;"><strong>Date:</strong> </p>
        </div>
      </div>
    `
    if (shouldGroupByClass) {
      const grouped = await listTroncStudents(targetId, {
        sortBy: safeSortBy,
        groupByClass: true,
      })

      const sections = (grouped?.grouped || [])
        .map((entry: any) => ({
          label: entry?.classe?.description || 'Classe',
          students: entry?.students || [],
        }))
        .filter((entry: any) => Array.isArray(entry.students) && entry.students.length > 0)

      return renderSectionsTables(
        `Liste d'examens`,
        sections,
        ['N°', 'Nom', 'Prénom'],
        (studentsInSection) => studentsInSection.map((s: any, index: number) => [String(index + 1), s.nom, s.prenom]),
        subheader,
      )
    }

    return renderSimpleTable(
      `Liste d'examens`,
      target.label,
      ['N°', 'Nom', 'Prénom'],
      students.map((s, index) => [String(index + 1), s.nom, s.prenom]),
      subheader
    )
  }

  if (listType === 'emargement') {
    const subHeader = `
      <div style="
        display: grid;
        grid-template-columns: 1fr 2fr;
        border: 1px solid #000;
        font-size: 18px;
        margin-bottom: 16px;
      ">
        <div style="padding: 10px; border-right: 1px solid #000; font-size: 18px; font-weight: bold;">
          <p style="text-align: left; margin: 5px;"><strong>Classe/Tronc:</strong> ${target.label}</p>
          <p style="text-align: left; margin: 5px;"><strong>Niveau:</strong> </p>
        </div>
        <div style="padding: 10px; font-size: 18px; font-weight: bold;">
          <p style="text-align: left; margin: 5px;"><strong>Professeur:</strong> </p>
          <p style="text-align: left; margin: 5px;"><strong>Matière:</strong> </p>
          <p style="text-align: left; margin: 5px;"><strong>Signature:</strong> </p>
        </div>
      </div>
    `
    if (shouldGroupByClass) {
      const grouped = await listTroncStudents(targetId, {
        sortBy: safeSortBy,
        groupByClass: true,
      })

      const sections = (grouped?.grouped || [])
        .map((entry: any) => ({
          label: entry?.classe?.description || 'Classe',
          students: entry?.students || [],
        }))
        .filter((entry: any) => Array.isArray(entry.students) && entry.students.length > 0)

      return renderSectionsTables(
        `Liste d'émargement`,
        sections,
        ['Nom', 'Prénom', 'Signature', 'Note examen'],
        (studentsInSection) => studentsInSection.map((s: any) => [s.nom, s.prenom, '', '']),
        subHeader,
      )
    }

    return renderSimpleTable(
      `Liste d'émargement`,
      target.label,
      ['Nom', 'Prénom', 'Signature', 'Note examen'],
      students.map((s) => [s.nom, s.prenom, '', '']),
      subHeader
    )
  }

  const columns = options.columns || ['nom', 'prenom']
  if (shouldGroupByClass) {
    const grouped = await listTroncStudents(targetId, {
      sortBy: safeSortBy,
      groupByClass: true,
    })

    const sections = (grouped?.grouped || [])
      .map((entry: any) => ({
        label: entry?.classe?.description || 'Classe',
        students: entry?.students || [],
      }))
      .filter((entry: any) => Array.isArray(entry.students) && entry.students.length > 0)

    return renderSectionsTables(
      'Liste personnalisée',
      sections,
      columns,
      (studentsInSection) => studentsInSection.map((s: any) => {
        const row = s as Record<string, unknown>
        return columns.map((column: string) => String(row[column] ?? ''))
      }),
    )
  }

  return renderSimpleTable(
    'Liste personnalisée',
    target.label,
    columns,
    students.map((s) => {
      const row = s as Record<string, unknown>
      return columns.map((column: string) => String(row[column] ?? ''))
    }),
  )
}
