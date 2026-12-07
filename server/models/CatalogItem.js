import mongoose from 'mongoose'

const catalogItemSchema = new mongoose.Schema(
  {
    category: { type: String, required: true, enum: ['courses', 'departments'] },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    nameKey: { type: String, required: true, lowercase: true, trim: true },
  },
  { timestamps: true },
)

catalogItemSchema.index({ category: 1, nameKey: 1 }, { unique: true })

export default mongoose.model('CatalogItem', catalogItemSchema)
