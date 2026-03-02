import { createError, readBody } from 'h3'
import { generatePrintableHtml } from '../../services/print.service'

export default defineEventHandler(async (event) => {
  const body = await readBody<any>(event)
  if (!body.listType || !body.targetType || !body.targetId) {
    throw createError({ statusCode: 400, statusMessage: 'Paramètres impression requis' })
  }

  const html = await generatePrintableHtml({
    listType: body.listType,
    targetType: body.targetType,
    targetId: Number(body.targetId),
    options: body.options || {},
  })

  return { html }
})
