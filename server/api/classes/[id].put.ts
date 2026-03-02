import { createError, readBody } from 'h3'
import { updateClasse } from '../../services/class.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const body = await readBody<any>(event)
  const updated = await updateClasse(id, body)
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Classe introuvable' })
  }
  return updated
})
