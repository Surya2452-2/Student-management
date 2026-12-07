import mongoose from 'mongoose'

const adminActivitySchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true },
    actorName: { type: String, required: true },
    actorEmail: { type: String, required: true },
    action: { type: String, required: true, maxlength: 80 },
    targetType: { type: String, required: true, maxlength: 40 },
    targetId: { type: String, default: '', maxlength: 80 },
    summary: { type: String, required: true, maxlength: 240 },
  },
  { timestamps: true },
)

adminActivitySchema.index({ createdAt: -1 })

export default mongoose.model('AdminActivity', adminActivitySchema)
