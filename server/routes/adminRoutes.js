import { Router } from 'express'
import { createAdmin, deleteAdmin, listAdmins } from '../controllers/adminController.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = Router()
router.use(requireAdmin)
router.get('/', listAdmins)
router.post('/', createAdmin)
router.delete('/:id', deleteAdmin)

export default router
