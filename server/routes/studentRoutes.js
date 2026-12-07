import { Router } from 'express'
import {
  createStudent,
  archiveStudent,
  archiveStudentsBulk,
  deleteStudent,
  exportStudents,
  getStudent,
  getStudentOptions,
  getStudents,
  importStudents,
  previewStudentImport,
  restoreStudent,
  updateStudentsStatus,
  updateStudent,
} from '../controllers/studentsController.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = Router()

router.use(requireAdmin)
router.route('/')
  .get(getStudents)
  .post(createStudent)
router.get('/export', exportStudents)
router.get('/options', getStudentOptions)
router.patch('/bulk/status', updateStudentsStatus)
router.patch('/bulk/archive', archiveStudentsBulk)
router.post('/import/preview', previewStudentImport)
router.post('/import', importStudents)
router.patch('/:id/archive', archiveStudent)
router.patch('/:id/restore', restoreStudent)
router.route('/:id')
  .get(getStudent)
  .put(updateStudent)
  .delete(deleteStudent)

export default router
