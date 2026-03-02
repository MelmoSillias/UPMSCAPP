import { createError, getQuery } from 'h3'
import { getPrintPreference } from '../../services/print.service'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  if (!query.listType || !query.targetType || !query.targetId) {
    throw createError({ statusCode: 400, statusMessage: 'Paramètres requis' })
  }

  try {
    const options = await getPrintPreference(
      query.listType as any,
      query.targetType as any,
      Number(query.targetId),
    )

    return { options }
  } catch (err: any) {
    // Log full error for debugging in production preview
    // eslint-disable-next-line no-console
    console.error('Error in /api/print/preferences', err?.stack || err)
    throw createError({ statusCode: 500, statusMessage: String(err?.message || err) })
  }
})
