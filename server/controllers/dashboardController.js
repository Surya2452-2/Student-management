import Student from '../models/Student.js'
import CatalogItem from '../models/CatalogItem.js'

export async function getStats(req, res) {
  const [result, totalCourses, totalDepartments] = await Promise.all([
    Student.aggregate([
      { $match: { archivedAt: null } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          activeStudents: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        },
      },
    ]),
    CatalogItem.countDocuments({ category: 'courses' }),
    CatalogItem.countDocuments({ category: 'departments' }),
  ])
  const totals = result[0] || { totalStudents: 0, activeStudents: 0 }

  res.json({
    totalStudents: totals.totalStudents,
    activeStudents: totals.activeStudents,
    totalCourses,
    totalDepartments,
  })
}

export async function getRecentStudents(req, res) {
  const students = await Student.find({ archivedAt: null })
    .sort({ createdAt: -1, _id: -1 })
    .limit(5)

  res.json({ students })
}
