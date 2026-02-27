import { listBases } from '../../services/base.service'

export default defineEventHandler(async () => {
  return listBases()
})
