import AdminActivity from '../models/AdminActivity.js'
import HttpError from '../utils/httpError.js'

export async function getActivity(req, res) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page)
  const limit = req.query.limit === undefined ? 25 : Number(req.query.limit)
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, 'Pagination values must be positive integers; limit cannot exceed 100.')
  }

  const [activities, total] = await Promise.all([
    AdminActivity.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    AdminActivity.countDocuments(),
  ])
  res.json({
    activities,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  })
}
