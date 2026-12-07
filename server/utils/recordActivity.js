import AdminActivity from '../models/AdminActivity.js'

export async function recordActivity(req, entry) {
  try {
    await AdminActivity.create({
      actorId: req.admin.id,
      actorName: req.admin.name,
      actorEmail: req.admin.email,
      ...entry,
    })
  } catch (error) {
    console.error('Unable to record admin activity.', error)
  }
}
