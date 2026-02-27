import { createError, readBody } from 'h3'
import { updateStudent } from '../../services/student.service'
import { requireNumberParam } from '../../utils/http'

export default defineEventHandler(async (event) => {
  const id = requireNumberParam(event.context.params?.id)
  const body = await readBody<any>(event)
  const updated = await updateStudent(id, body)
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'Étudiant introuvable' })
  }
  return updated
})
