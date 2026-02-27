import { createError } from 'h3'
import { getClasse } from '../../services/class.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const data = await getClasse(id)
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Classe introuvable' })
  }
  return data
})
