import mongoose from 'mongoose'
import Student from '../models/Student.js'
import CatalogItem from '../models/CatalogItem.js'
import HttpError from '../utils/httpError.js'
import { studentFields, validateStudentInput } from '../utils/studentValidation.js'
import { recordActivity } from '../utils/recordActivity.js'

const validStatuses = new Set(['active', 'inactive', 'graduated'])
const importLimit = 500

function parsePageValue(value, fallback, max) {
  if (value === undefined) return fallback
  if (!/^\d+$/.test(value)) throw new HttpError(400, 'Pagination values must be positive integers.')
  const parsed = Number(value)
  if (parsed < 1 || (max && parsed > max)) {
    throw new HttpError(400, `Pagination value must be between 1 and ${max}.`)
  }
  return parsed
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function validatedBody(body) {
  const { value, errors } = validateStudentInput(body)
  if (errors.length) throw new HttpError(400, errors.join(' '))
  return value
}

function buildStudentFilter(query) {
  const filter = { archivedAt: query.archived === 'true' ? { $ne: null } : null }
  if (query.archived !== undefined && !['true', 'false'].includes(query.archived)) {
    throw new HttpError(400, 'archived must be true or false.')
  }
  if (query.status !== undefined) {
    if (typeof query.status !== 'string' || !validStatuses.has(query.status.toLowerCase())) {
      throw new HttpError(400, 'status must be active, inactive, or graduated.')
    }
    filter.status = query.status.toLowerCase()
  }
  for (const field of ['course', 'department']) {
    if (query[field] !== undefined) {
      if (typeof query[field] !== 'string' || !query[field].trim()) {
        throw new HttpError(400, `${field} filter must be a non-empty string.`)
      }
      filter[field] = new RegExp(`^${escapeRegex(query[field].trim())}$`, 'i')
    }
  }
  if (query.search !== undefined) {
    if (typeof query.search !== 'string' || query.search.length > 120) {
      throw new HttpError(400, 'search must be text no longer than 120 characters.')
    }
    const search = query.search.trim()
    if (search) {
      const matcher = new RegExp(escapeRegex(search), 'i')
      filter.$or = [
        { fullName: matcher },
        { studentId: matcher },
        { email: matcher },
      ]
    }
  }
  return filter
}

function handleDuplicateKey(error) {
  if (error.code !== 11000) throw error
  const field = Object.keys(error.keyPattern || {})[0]
  const label = field === 'studentId' ? 'Student ID' : 'Email address'
  throw new HttpError(409, `${label} is already in use.`)
}

export async function getStudents(req, res) {
  const page = parsePageValue(req.query.page, 1, Number.MAX_SAFE_INTEGER)
  const limit = parsePageValue(req.query.limit, 20, 100)
  const filter = buildStudentFilter(req.query)

  const [students, totalStudents] = await Promise.all([
    Student.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Student.countDocuments(filter),
  ])
  res.json({
    students,
    totalStudents,
    page,
    limit,
    totalPages: Math.ceil(totalStudents / limit),
  })
}

export async function getStudent(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Student ID is invalid.')
  }
  const student = await Student.findById(req.params.id)
  if (!student) throw new HttpError(404, 'Student was not found.')
  res.json({ student })
}

export async function getStudentOptions(req, res) {
  const [studentCourses, studentDepartments, catalogCourses, catalogDepartments] = await Promise.all([
    Student.distinct('course'),
    Student.distinct('department'),
    CatalogItem.distinct('name', { category: 'courses' }),
    CatalogItem.distinct('name', { category: 'departments' }),
  ])
  res.json({
    courses: [...new Set([...studentCourses, ...catalogCourses])].filter(Boolean).sort((left, right) => left.localeCompare(right)),
    departments: [...new Set([...studentDepartments, ...catalogDepartments])].filter(Boolean).sort((left, right) => left.localeCompare(right)),
  })
}

export async function createStudent(req, res) {
  const value = validatedBody(req.body)
  try {
    const student = await Student.create(value)
    await recordActivity(req, {
      action: 'student.created',
      targetType: 'student',
      targetId: student.id,
      summary: `Created student record ${student.studentId}.`,
    })
    res.status(201).json({ student })
  } catch (error) {
    handleDuplicateKey(error)
  }
}

export async function updateStudent(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Student ID is invalid.')
  }
  const existingStudent = await Student.findById(req.params.id)
  if (!existingStudent) throw new HttpError(404, 'Student was not found.')
  if (existingStudent.archivedAt) throw new HttpError(409, 'Restore this student before editing the record.')
  const value = validatedBody(req.body)
  try {
    const student = await Student.findByIdAndUpdate(
      req.params.id,
      { $set: value },
      { new: true, runValidators: true },
    )
    if (!student) throw new HttpError(404, 'Student was not found.')
    await recordActivity(req, {
      action: 'student.updated',
      targetType: 'student',
      targetId: student.id,
      summary: `Updated student record ${student.studentId}.`,
    })
    res.json({ student })
  } catch (error) {
    handleDuplicateKey(error)
  }
}

export async function deleteStudent(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Student ID is invalid.')
  }
  const student = await Student.findByIdAndDelete(req.params.id)
  if (!student) throw new HttpError(404, 'Student was not found.')
  await recordActivity(req, {
    action: 'student.deleted',
    targetType: 'student',
    targetId: student.id,
    summary: `Permanently deleted student record ${student.studentId}.`,
  })
  res.json({ message: 'Student deleted successfully.' })
}

function csvCell(value) {
  let text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? '')
  if (/^[=+\-@\t\r]/.test(text)) text = `\t${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export async function exportStudents(req, res) {
  const filter = buildStudentFilter(req.query)
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="students.csv"',
    'Cache-Control': 'no-store',
  })
  res.write(`${studentFields.join(',')}\r\n`)
  try {
    const cursor = Student.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .cursor()
    for await (const student of cursor) {
      res.write(`${studentFields.map((field) => csvCell(student[field])).join(',')}\r\n`)
    }
    res.end()
  } catch (error) {
    console.error('Unable to export student CSV.', error)
    res.destroy(error)
  }
}

export async function updateStudentsStatus(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).some((key) => !['studentIds', 'status'].includes(key))) {
    throw new HttpError(400, 'Only studentIds and status are allowed.')
  }
  if (!Array.isArray(body.studentIds) || body.studentIds.length < 1 || body.studentIds.length > 100) {
    throw new HttpError(400, 'Select between 1 and 100 students.')
  }
  if (!validStatuses.has(body.status)) {
    throw new HttpError(400, 'status must be active, inactive, or graduated.')
  }
  if (body.studentIds.some((id) => !mongoose.isObjectIdOrHexString(id))) {
    throw new HttpError(400, 'Every student ID must be valid.')
  }

  const studentIds = [...new Set(body.studentIds)]
  const result = await Student.updateMany(
    { _id: { $in: studentIds }, archivedAt: null },
    { $set: { status: body.status } },
  )
  await recordActivity(req, {
    action: 'student.bulk_status_updated',
    targetType: 'student',
    targetId: '',
    summary: `Changed ${result.modifiedCount} student status${result.modifiedCount === 1 ? '' : 'es'} to ${body.status}.`,
  })
  res.json({ updated: result.modifiedCount })
}

export async function archiveStudentsBulk(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).some((key) => key !== 'studentIds')) {
    throw new HttpError(400, 'Only studentIds are allowed.')
  }
  if (!Array.isArray(body.studentIds) || body.studentIds.length < 1 || body.studentIds.length > 100) {
    throw new HttpError(400, 'Select between 1 and 100 students.')
  }
  if (body.studentIds.some((id) => !mongoose.isObjectIdOrHexString(id))) {
    throw new HttpError(400, 'Every student ID must be valid.')
  }

  const studentIds = [...new Set(body.studentIds)]
  const result = await Student.updateMany(
    { _id: { $in: studentIds }, archivedAt: null },
    { $set: { archivedAt: new Date() } },
  )
  await recordActivity(req, {
    action: 'student.bulk_archived',
    targetType: 'student',
    targetId: '',
    summary: `Archived ${result.modifiedCount} student record${result.modifiedCount === 1 ? '' : 's'}.`,
  })
  res.json({ archived: result.modifiedCount })
}

export async function archiveStudent(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Student ID is invalid.')
  }
  const student = await Student.findById(req.params.id)
  if (!student) throw new HttpError(404, 'Student was not found.')
  if (student.archivedAt) throw new HttpError(409, 'Student is already archived.')
  student.archivedAt = new Date()
  await student.save()
  await recordActivity(req, {
    action: 'student.archived',
    targetType: 'student',
    targetId: student.id,
    summary: `Archived student record ${student.studentId}.`,
  })
  res.json({ student })
}

export async function restoreStudent(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Student ID is invalid.')
  }
  const student = await Student.findById(req.params.id)
  if (!student) throw new HttpError(404, 'Student was not found.')
  if (!student.archivedAt) throw new HttpError(409, 'Student is not archived.')
  student.archivedAt = null
  await student.save()
  await recordActivity(req, {
    action: 'student.restored',
    targetType: 'student',
    targetId: student.id,
    summary: `Restored student record ${student.studentId}.`,
  })
  res.json({ student })
}

async function validateImportRecords(records) {
  if (!Array.isArray(records) || records.length < 1 || records.length > importLimit) {
    throw new HttpError(400, `records must contain between 1 and ${importLimit} students.`)
  }

  const seenStudentIds = new Set()
  const seenEmails = new Set()
  const rows = []
  for (const [index, record] of records.entries()) {
    const validation = validateStudentInput(record)
    const errors = [...validation.errors]
    let value = validation.value
    let existingId = ''
    let match = null

    if (value) {
      if (seenStudentIds.has(value.studentId)) errors.push('Student ID is duplicated in this file.')
      if (seenEmails.has(value.email)) errors.push('Email address is duplicated in this file.')
      seenStudentIds.add(value.studentId)
      seenEmails.add(value.email)

      const [studentMatch, emailMatch] = await Promise.all([
        Student.findOne({ studentId: value.studentId }),
        Student.findOne({ email: value.email }),
      ])
      if (studentMatch?.archivedAt) {
        errors.push('This student is archived. Restore the record before importing changes.')
      } else if (studentMatch && emailMatch && studentMatch.id !== emailMatch.id) {
        errors.push('Email address belongs to a different student ID.')
      } else if (emailMatch && !studentMatch) {
        errors.push('Email address belongs to a different student ID.')
      } else if (studentMatch) {
        existingId = studentMatch.id
        match = 'update'
      } else {
        match = 'create'
      }
    }
    rows.push({ rowNumber: index + 2, value: value || null, match: errors.length ? null : match, existingId, errors })
  }
  return rows
}

function importRecordsFromBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || Object.keys(body).some((key) => key !== 'records')) {
    throw new HttpError(400, 'Only the records field is allowed.')
  }
  return body.records
}

export async function previewStudentImport(req, res) {
  const records = importRecordsFromBody(req.body)
  const rows = await validateImportRecords(records)
  res.json({
    rows,
    valid: rows.filter((row) => row.errors.length === 0).length,
    invalid: rows.filter((row) => row.errors.length > 0).length,
  })
}

export async function importStudents(req, res) {
  const records = importRecordsFromBody(req.body)
  const rows = await validateImportRecords(records)
  let created = 0
  let updated = 0
  let failed = 0
  const errors = []

  for (const row of rows) {
    if (row.errors.length) {
      failed += 1
      errors.push({ rowNumber: row.rowNumber, errors: row.errors })
      continue
    }
    try {
      if (row.match === 'update') {
        const student = await Student.findByIdAndUpdate(
          row.existingId,
          { $set: row.value },
          { new: true, runValidators: true },
        )
        if (!student) throw new Error('Student was removed during import.')
        updated += 1
      } else {
        await Student.create(row.value)
        created += 1
      }
    } catch (error) {
      if (error.code !== 11000) throw error
      failed += 1
      errors.push({
        rowNumber: row.rowNumber,
        errors: ['Student ID or email became unavailable during import.'],
      })
    }
  }

  await recordActivity(req, {
    action: 'student.csv_imported',
    targetType: 'student',
    targetId: '',
    summary: `Imported ${created} new and updated ${updated} student records; ${failed} row${failed === 1 ? '' : 's'} failed.`,
  })
  res.json({ created, updated, failed, errors })
}
