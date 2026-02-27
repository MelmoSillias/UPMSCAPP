import { initDbSchema } from '../db/drizzle'
import { ensureDefaultFixtures } from '../services/seed.service'

let bootstrapped = false

export default defineNitroPlugin(async () => {
  if (bootstrapped) return
  await initDbSchema()
  await ensureDefaultFixtures()
  bootstrapped = true
})
