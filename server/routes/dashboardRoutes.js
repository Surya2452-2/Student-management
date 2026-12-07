import { Router } from 'express'
import { getRecentStudents, getStats } from '../controllers/dashboardController.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = Router()

router.get('/stats', requireAdmin, getStats)
router.get('/recent-students', requireAdmin, getRecentStudents)

export default router
