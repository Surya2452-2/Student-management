import { Router } from 'express'
import { getActivity } from '../controllers/activityController.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = Router()
router.use(requireAdmin)
router.get('/', getActivity)

export default router
