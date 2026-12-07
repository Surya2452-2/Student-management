import mongoose from 'mongoose'

const studentSchema = new mongoose.Schema(
  {
    studentId: { type: String, required: true, unique: true, trim: true, uppercase: true },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 25,
      match: /^\+?[\d\s().-]{7,25}$/,
    },
    gender: {
      type: String,
      required: true,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
    },
    dateOfBirth: { type: Date, required: true },
    address: { type: String, required: true, trim: true, maxlength: 500 },
    course: { type: String, required: true, trim: true, maxlength: 100 },
    department: { type: String, required: true, trim: true, maxlength: 100 },
    yearOfStudy: { type: Number, required: true, min: 1, max: 8, validate: Number.isInteger },
    admissionDate: { type: Date, required: true },
    status: {
      type: String,
      required: true,
      enum: ['active', 'inactive', 'graduated'],
      default: 'active',
    },
    archivedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true },
)

studentSchema.index({ fullName: 1 })

export default mongoose.model('Student', studentSchema)
