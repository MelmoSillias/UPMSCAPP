import { createError } from 'h3'

export function requireNumberParam(value: string | number | undefined, field = 'id') {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw createError({ statusCode: 400, statusMessage: `Paramètre ${field} invalide` })
  }
  return parsed
}
