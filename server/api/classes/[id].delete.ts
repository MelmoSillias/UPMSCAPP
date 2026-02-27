import { createError } from 'h3'
import { removeClasse } from '../../services/class.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const ok = await removeClasse(id)
  if (!ok) {
    throw createError({ statusCode: 404, statusMessage: 'Classe introuvable' })
  }
  return { success: true }
})
