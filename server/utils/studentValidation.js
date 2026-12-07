export const studentFields = Object.freeze([
  'studentId',
  'fullName',
  'email',
  'phone',
  'gender',
  'dateOfBirth',
  'address',
  'course',
  'department',
  'yearOfStudy',
  'admissionDate',
  'status',
])

const genders = new Set(['Male', 'Female', 'Other', 'Prefer not to say'])
const statuses = new Set(['active', 'inactive', 'graduated'])
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[\d\s().-]{7,25}$/

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export function validateStudentInput(input) {
  const errors = []
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: ['A JSON object is required.'] }
  }

  for (const key of Object.keys(input)) {
    if (!studentFields.includes(key)) errors.push(`Unknown field: ${key}.`)
  }

  const normalized = {}
  for (const field of studentFields) {
    if (!Object.hasOwn(input, field)) {
      errors.push(`${field} is required.`)
    } else if (field !== 'yearOfStudy' && typeof input[field] !== 'string') {
      errors.push(`${field} must be a string.`)
    }
  }
  if (
    Object.hasOwn(input, 'yearOfStudy')
    && typeof input.yearOfStudy !== 'number'
    && typeof input.yearOfStudy !== 'string'
  ) {
    errors.push('yearOfStudy must be a number.')
  }
  if (errors.length) return { errors }

  normalized.studentId = String(input.studentId).trim().toUpperCase()
  normalized.fullName = String(input.fullName).trim()
  normalized.email = String(input.email).trim().toLowerCase()
  normalized.phone = String(input.phone).trim()
  normalized.gender = input.gender
  normalized.address = String(input.address).trim()
  normalized.course = String(input.course).trim()
  normalized.department = String(input.department).trim()
  normalized.status = String(input.status).trim().toLowerCase()

  const yearOfStudy = Number(input.yearOfStudy)
  normalized.yearOfStudy = yearOfStudy

  if (!normalized.studentId || normalized.studentId.length > 40) {
    errors.push('studentId must be between 1 and 40 characters.')
  }
  if (normalized.fullName.length < 2 || normalized.fullName.length > 100) {
    errors.push('fullName must be between 2 and 100 characters.')
  }
  if (normalized.email.length > 254 || !emailPattern.test(normalized.email)) {
    errors.push('A valid email address is required.')
  }
  if (!phonePattern.test(normalized.phone)) errors.push('A valid phone number is required.')
  if (!genders.has(normalized.gender)) errors.push('gender is not supported.')
  if (!normalized.address || normalized.address.length > 500) errors.push('address is required and must be at most 500 characters.')
  if (!normalized.course || normalized.course.length > 100) errors.push('course is required and must be at most 100 characters.')
  if (!normalized.department || normalized.department.length > 100) errors.push('department is required and must be at most 100 characters.')
  if (!Number.isInteger(yearOfStudy) || yearOfStudy < 1 || yearOfStudy > 8) {
    errors.push('yearOfStudy must be an integer from 1 to 8.')
  }
  if (!statuses.has(normalized.status)) errors.push('status must be active, inactive, or graduated.')
  if (!isValidDateOnly(input.dateOfBirth)) errors.push('dateOfBirth must be a valid YYYY-MM-DD date.')
  if (!isValidDateOnly(input.admissionDate)) errors.push('admissionDate must be a valid YYYY-MM-DD date.')

  if (errors.length) return { errors }
  normalized.dateOfBirth = new Date(`${input.dateOfBirth}T00:00:00.000Z`)
  normalized.admissionDate = new Date(`${input.admissionDate}T00:00:00.000Z`)
  return { value: normalized, errors: [] }
}
