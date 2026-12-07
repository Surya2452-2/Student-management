import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from '../app.js'
import Admin from '../models/Admin.js'
import AdminActivity from '../models/AdminActivity.js'
import CatalogItem from '../models/CatalogItem.js'
import Student from '../models/Student.js'

process.env.JWT_SECRET = 'test-secret-value-that-is-at-least-thirty-two-characters'
process.env.CLIENT_ORIGIN = 'http://localhost:5173'

const credentials = { email: 'admin@example.com', password: 'a-secure-test-password' }
const studentRecord = {
  studentId: 'STU-1001',
  fullName: 'Avery Johnson',
  email: 'avery@example.com',
  phone: '+1 555 123 4567',
  gender: 'Other',
  dateOfBirth: '2005-04-12',
  address: '12 College Avenue',
  course: 'Computer Science',
  department: 'Engineering',
  yearOfStudy: 2,
  admissionDate: '2024-09-01',
  status: 'active',
}
const adminId = new mongoose.Types.ObjectId().toString()
const app = createApp()
const originalAdminMethods = {
  create: Admin.create,
  find: Admin.find,
  findOne: Admin.findOne,
  findById: Admin.findById,
  findByIdAndDelete: Admin.findByIdAndDelete,
  countDocuments: Admin.countDocuments,
}
const originalActivityMethods = {
  create: AdminActivity.create,
  find: AdminActivity.find,
  countDocuments: AdminActivity.countDocuments,
}
const originalStudentMethods = {
  create: Student.create,
  find: Student.find,
  findOne: Student.findOne,
  aggregate: Student.aggregate,
  updateMany: Student.updateMany,
  countDocuments: Student.countDocuments,
  distinct: Student.distinct,
  findById: Student.findById,
  findByIdAndUpdate: Student.findByIdAndUpdate,
  findByIdAndDelete: Student.findByIdAndDelete,
}
const originalCatalogMethods = {
  find: CatalogItem.find,
  create: CatalogItem.create,
  findOneAndDelete: CatalogItem.findOneAndDelete,
  findOne: CatalogItem.findOne,
  findOneAndUpdate: CatalogItem.findOneAndUpdate,
  distinct: CatalogItem.distinct,
  countDocuments: CatalogItem.countDocuments,
  updateOne: CatalogItem.updateOne,
}

let admin
let admins
let students
let catalogItems
let activities

function matches(student, filter = {}) {
  return Object.entries(filter).every(([key, value]) => {
    if (key === '$or') {
      return value.some((condition) => {
        const [field, matcher] = Object.entries(condition)[0]
        return matcher.test(student[field])
      })
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      if ('$in' in value) return value.$in.includes(student[key])
      if ('$ne' in value) return student[key] !== value.$ne && !(value.$ne === null && student[key] === undefined)
    }
    if (value instanceof RegExp) return value.test(student[key])
    if (value === null && student[key] === undefined) return true
    return student[key] === value
  })
}

function addDocumentId(document) {
  Object.defineProperty(document, 'id', { get() { return this._id }, enumerable: false })
  return document
}

function installModelDoubles() {
  Admin.create = async (value) => {
    if (admins.some((item) => item.email === value.email)) {
      const error = new Error('Duplicate administrator.')
      error.code = 11000
      throw error
    }
    const item = addDocumentId({ ...value, _id: new mongoose.Types.ObjectId().toString(), createdAt: new Date(), tokenVersion: 0 })
    item.save = async () => item
    admins.push(item)
    return item
  }
  Admin.findOne = (filter) => ({
    select: async () => admins.find((item) => matches(item, filter)) || null,
  })
  Admin.findById = (id) => ({
    select: async () => admins.find((item) => item.id === id || item._id === id) || null,
  })
  Admin.find = () => ({
    select() { return this },
    sort() { return Promise.resolve(admins) },
  })
  Admin.findByIdAndDelete = async (id) => {
    const index = admins.findIndex((item) => item.id === id || item._id === id)
    return index < 0 ? null : admins.splice(index, 1)[0]
  }
  Admin.countDocuments = async () => admins.length

  AdminActivity.create = async (entry) => {
    const item = addDocumentId({ ...entry, _id: new mongoose.Types.ObjectId().toString(), createdAt: new Date() })
    activities.push(item)
    return item
  }
  AdminActivity.find = () => {
    const query = {
      offset: 0,
      count: Infinity,
      sort() { return this },
      skip(value) { this.offset = value; return this },
      limit(value) { this.count = value; return this },
      then(resolve, reject) {
        return Promise.resolve([...activities].reverse().slice(this.offset, this.offset + this.count)).then(resolve, reject)
      },
    }
    return query
  }
  AdminActivity.countDocuments = async () => activities.length

  Student.create = async (value) => {
    const duplicateField = students.some((student) => student.studentId === value.studentId)
      ? 'studentId'
      : students.some((student) => student.email === value.email)
        ? 'email'
        : null
    if (duplicateField) {
      const error = new Error('Duplicate student record.')
      error.code = 11000
      error.keyPattern = { [duplicateField]: 1 }
      throw error
    }
    const now = new Date()
    const student = addDocumentId({ archivedAt: null, ...value, _id: new mongoose.Types.ObjectId().toString(), createdAt: now, updatedAt: now })
    student.save = async () => student
    students.push(student)
    return student
  }
  Student.find = (filter) => {
    const result = () => students
      .filter((student) => matches(student, filter))
      .sort((left, right) => right.createdAt - left.createdAt)
    const query = {
      offset: 0,
      count: Infinity,
      sort() { return this },
      skip(value) { this.offset = value; return this },
      limit(value) { this.count = value; return this },
      cursor() {
        const values = result().slice(this.offset, this.offset + this.count)
        return { async *[Symbol.asyncIterator]() { yield* values } }
      },
      then(resolve, reject) {
        return Promise.resolve(result().slice(this.offset, this.offset + this.count)).then(resolve, reject)
      },
    }
    return query
  }
  Student.findOne = async (filter) => students.find((student) => matches(student, filter)) || null
  Student.aggregate = async () => {
    const active = students.filter((student) => !student.archivedAt)
    return active.length ? [{
      totalStudents: active.length,
      activeStudents: active.filter((student) => student.status === 'active').length,
    }] : []
  }
  Student.countDocuments = async (filter) => students.filter((student) => matches(student, filter)).length
  Student.updateMany = async (filter, update) => {
    const matchesStudents = students.filter((student) => matches(student, filter))
    for (const student of matchesStudents) Object.assign(student, update.$set)
    return { matchedCount: matchesStudents.length, modifiedCount: matchesStudents.length }
  }
  Student.distinct = async (field) => [...new Set(students.map((student) => student[field]).filter(Boolean))]
  Student.findById = async (id) => students.find((student) => student._id === id) || null
  Student.findByIdAndUpdate = async (id, update) => {
    const student = students.find((item) => item._id === id)
    if (!student) return null
    Object.assign(student, update.$set, { updatedAt: new Date() })
    return student
  }
  Student.findByIdAndDelete = async (id) => {
    const index = students.findIndex((student) => student._id === id)
    return index < 0 ? null : students.splice(index, 1)[0]
  }

  CatalogItem.find = (filter) => {
    const query = {
      select() { return this },
      sort() {
        return Promise.resolve(catalogItems
          .filter((item) => item.category === filter.category)
          .sort((left, right) => left.name.localeCompare(right.name)))
      },
    }
    return query
  }
  CatalogItem.findOne = async (filter) => catalogItems.find((item) => matches(item, filter)) || null
  CatalogItem.create = async (value) => {
    if (catalogItems.some((item) => item.category === value.category && item.nameKey === value.nameKey)) {
      const error = new Error('Duplicate catalog item.')
      error.code = 11000
      error.keyPattern = { category: 1, nameKey: 1 }
      throw error
    }
    const item = addDocumentId({ ...value, _id: new mongoose.Types.ObjectId().toString(), createdAt: new Date() })
    catalogItems.push(item)
    return item
  }
  CatalogItem.findOneAndUpdate = async (filter, update) => {
    const item = catalogItems.find((entry) => matches(entry, filter))
    if (!item) return null
    if (catalogItems.some((entry) => entry._id !== item._id && entry.category === item.category && entry.nameKey === update.$set.nameKey)) {
      const error = new Error('Duplicate catalog item.')
      error.code = 11000
      throw error
    }
    Object.assign(item, update.$set)
    return item
  }
  CatalogItem.findOneAndDelete = async (filter) => {
    const index = catalogItems.findIndex((item) => item._id === filter._id && item.category === filter.category)
    return index < 0 ? null : catalogItems.splice(index, 1)[0]
  }
  CatalogItem.distinct = async (field, filter) => [...new Set(
    catalogItems.filter((item) => !filter || item.category === filter.category).map((item) => item[field]).filter(Boolean),
  )]
  CatalogItem.countDocuments = async (filter) => catalogItems.filter((item) => (
    Object.entries(filter).every(([key, value]) => item[key] === value)
  )).length
  CatalogItem.updateOne = async () => ({ upsertedCount: 0 })
}

async function getToken() {
  const response = await request(app).post('/api/auth/login').send(credentials)
  assert.equal(response.status, 200)
  return response.body.token
}

beforeEach(async () => {
  students = []
  catalogItems = []
  activities = []
  admin = addDocumentId({
    _id: adminId,
    name: 'Test Administrator',
    email: credentials.email,
    passwordHash: await bcrypt.hash(credentials.password, 4),
    tokenVersion: 0,
  })
  admin.save = async () => admin
  admins = [admin]
  installModelDoubles()
})

afterEach(() => {
  Object.assign(Admin, originalAdminMethods)
  Object.assign(AdminActivity, originalActivityMethods)
  Object.assign(Student, originalStudentMethods)
  Object.assign(CatalogItem, originalCatalogMethods)
})

test('admin login issues a JWT and rejects invalid credentials', async () => {
  const success = await request(app).post('/api/auth/login').send(credentials)
  assert.equal(success.status, 200)
  assert.ok(success.body.token)
  assert.equal(success.body.admin.name, 'Test Administrator')
  assert.equal(success.body.admin.email, credentials.email)

  const failure = await request(app)
    .post('/api/auth/login')
    .send({ ...credentials, password: 'incorrect-password' })
  assert.equal(failure.status, 401)
})

test('student CRUD, query filters, and dashboard stats are protected and consistent', async () => {
  const unauthorized = await request(app).get('/api/students')
  assert.equal(unauthorized.status, 401)
  const token = await getToken()

  const create = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send(studentRecord)
  assert.equal(create.status, 201)
  assert.equal(create.body.student.studentId, 'STU-1001')
  const studentId = create.body.student._id

  const list = await request(app)
    .get('/api/students?search=avery&page=1&limit=1&department=Engineering&status=active')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(list.status, 200)
  assert.equal(list.body.totalStudents, 1)
  assert.equal(list.body.students[0]._id, studentId)
  assert.equal(list.body.totalPages, 1)

  const options = await request(app)
    .get('/api/students/options')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(options.status, 200)
  assert.deepEqual(options.body.courses, ['Computer Science'])
  assert.deepEqual(options.body.departments, ['Engineering'])

  const details = await request(app)
    .get(`/api/students/${studentId}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(details.status, 200)
  assert.equal(details.body.student.email, 'avery@example.com')

  const updated = await request(app)
    .put(`/api/students/${studentId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ ...studentRecord, status: 'graduated', course: 'Data Science' })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.student.status, 'graduated')
  assert.equal(updated.body.student.course, 'Data Science')

  const course = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Data Science' })
  assert.equal(course.status, 201)
  const department = await request(app)
    .post('/api/departments')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Engineering' })
  assert.equal(department.status, 201)

  const stats = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(stats.status, 200)
  assert.equal(stats.body.totalStudents, 1)
  assert.equal(stats.body.activeStudents, 0)
  assert.equal(stats.body.totalCourses, 1)
  assert.equal(stats.body.totalDepartments, 1)
  assert.equal('recentStudents' in stats.body, false)

  const recentStudents = await request(app)
    .get('/api/dashboard/recent-students')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(recentStudents.status, 200)
  assert.equal(recentStudents.body.students[0]._id, studentId)

  const deleted = await request(app)
    .delete(`/api/students/${studentId}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(deleted.status, 200)
  assert.match(deleted.body.message, /deleted/i)

  const afterDelete = await request(app)
    .get('/api/dashboard/stats')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(afterDelete.body.totalStudents, 0)
  assert.equal(afterDelete.body.totalCourses, 1)
  assert.equal(afterDelete.body.totalDepartments, 1)
  const recentStudentsAfterDelete = await request(app)
    .get('/api/dashboard/recent-students')
    .set('Authorization', `Bearer ${token}`)
  assert.deepEqual(recentStudentsAfterDelete.body.students, [])
})

test('student validation, unique constraints, and pagination errors return client errors', async () => {
  const token = await getToken()
  const invalid = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...studentRecord, dateOfBirth: '2005-02-31' })
  assert.equal(invalid.status, 400)

  const first = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send(studentRecord)
  assert.equal(first.status, 201)

  const duplicate = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...studentRecord, email: 'another@example.com' })
  assert.equal(duplicate.status, 409)

  const invalidPagination = await request(app)
    .get('/api/students?limit=101')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(invalidPagination.status, 400)
})

test('catalog items can be added and deleted without changing saved student values', async () => {
  const token = await getToken()
  const course = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Computer Science' })
  assert.equal(course.status, 201)

  const duplicateCourse = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: ' computer science ' })
  assert.equal(duplicateCourse.status, 409)

  const department = await request(app)
    .post('/api/departments')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Engineering' })
  assert.equal(department.status, 201)

  const list = await request(app)
    .get('/api/courses')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(list.status, 200)
  assert.equal(list.body.items.length, 1)
  assert.equal(list.body.items[0].name, 'Computer Science')

  const student = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send(studentRecord)
  assert.equal(student.status, 201)

  const removeCourse = await request(app)
    .delete(`/api/courses/${course.body.item._id}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(removeCourse.status, 200)
  assert.match(removeCourse.body.message, /Existing student records are unchanged/)

  const removeDepartment = await request(app)
    .delete(`/api/departments/${department.body.item._id}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(removeDepartment.status, 200)

  const studentStillExists = await request(app)
    .get(`/api/students/${student.body.student._id}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(studentStillExists.status, 200)
  assert.equal(studentStillExists.body.student.course, 'Computer Science')
  assert.equal(studentStillExists.body.student.department, 'Engineering')

  const options = await request(app)
    .get('/api/students/options')
    .set('Authorization', `Bearer ${token}`)
  assert.ok(options.body.courses.includes('Computer Science'))
  assert.ok(options.body.departments.includes('Engineering'))
})

test('student archive and restore preserve records while bulk status updates affect selected active rows', async () => {
  const token = await getToken()
  const student = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send(studentRecord)
  const id = student.body.student._id

  const archived = await request(app)
    .patch(`/api/students/${id}/archive`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(archived.status, 200)
  assert.ok(archived.body.student.archivedAt)

  const currentList = await request(app).get('/api/students').set('Authorization', `Bearer ${token}`)
  assert.equal(currentList.body.totalStudents, 0)
  const archivedList = await request(app).get('/api/students?archived=true').set('Authorization', `Bearer ${token}`)
  assert.equal(archivedList.body.totalStudents, 1)
  const archivedEdit = await request(app)
    .put(`/api/students/${id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ ...studentRecord, fullName: 'Should Not Update' })
  assert.equal(archivedEdit.status, 409)

  const restore = await request(app)
    .patch(`/api/students/${id}/restore`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(restore.status, 200)
  assert.equal(restore.body.student.archivedAt, null)

  const bulkUpdate = await request(app)
    .patch('/api/students/bulk/status')
    .set('Authorization', `Bearer ${token}`)
    .send({ studentIds: [id], status: 'inactive' })
  assert.equal(bulkUpdate.status, 200)
  assert.equal(bulkUpdate.body.updated, 1)
  const details = await request(app).get(`/api/students/${id}`).set('Authorization', `Bearer ${token}`)
  assert.equal(details.body.student.status, 'inactive')

  const dashboard = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${token}`)
  assert.equal(dashboard.body.totalStudents, 1)
  assert.equal(dashboard.body.activeStudents, 0)
  assert.equal(dashboard.body.totalCourses, 0)
  assert.equal(dashboard.body.totalDepartments, 0)
  const recentStudents = await request(app).get('/api/dashboard/recent-students').set('Authorization', `Bearer ${token}`)
  assert.equal(recentStudents.body.students.length, 1)
  assert.equal('statusBreakdown' in dashboard.body, false)

  const bulkArchive = await request(app)
    .patch('/api/students/bulk/archive')
    .set('Authorization', `Bearer ${token}`)
    .send({ studentIds: [id] })
  assert.equal(bulkArchive.status, 200)
  assert.equal(bulkArchive.body.archived, 1)
  const archivedDashboard = await request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${token}`)
  assert.equal(archivedDashboard.body.totalStudents, 0)
})

test('CSV import validates first, updates by student ID, reports conflicts, and exports filtered records', async () => {
  const token = await getToken()
  const base = { ...studentRecord }
  const preview = await request(app)
    .post('/api/students/import/preview')
    .set('Authorization', `Bearer ${token}`)
    .send({ records: [base] })
  assert.equal(preview.status, 200)
  assert.equal(preview.body.valid, 1)
  assert.equal(preview.body.rows[0].match, 'create')

  const imported = await request(app)
    .post('/api/students/import')
    .set('Authorization', `Bearer ${token}`)
    .send({ records: [base] })
  assert.equal(imported.status, 200)
  assert.equal(imported.body.created, 1)
  assert.equal(imported.body.failed, 0)

  const changed = { ...base, fullName: 'Avery Johnson Updated' }
  const updatePreview = await request(app)
    .post('/api/students/import/preview')
    .set('Authorization', `Bearer ${token}`)
    .send({ records: [changed] })
  assert.equal(updatePreview.body.rows[0].match, 'update')
  const updateImport = await request(app)
    .post('/api/students/import')
    .set('Authorization', `Bearer ${token}`)
    .send({ records: [changed] })
  assert.equal(updateImport.body.updated, 1)

  const emailConflict = await request(app)
    .post('/api/students/import/preview')
    .set('Authorization', `Bearer ${token}`)
    .send({ records: [{ ...studentRecord, studentId: 'STU-1002' }] })
  assert.equal(emailConflict.body.invalid, 1)
  assert.match(emailConflict.body.rows[0].errors.join(' '), /Email address belongs/)

  const exported = await request(app)
    .get('/api/students/export?search=Avery')
    .set('Authorization', `Bearer ${token}`)
  assert.equal(exported.status, 200)
  assert.match(exported.headers['content-type'], /text\/csv/)
  assert.match(exported.text, /studentId,fullName,email/)
  assert.match(exported.text, /Avery Johnson Updated/)
})

test('catalog items can be renamed while saved student values remain unchanged', async () => {
  const token = await getToken()
  const course = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Computer Science' })
  const student = await request(app)
    .post('/api/students')
    .set('Authorization', `Bearer ${token}`)
    .send(studentRecord)

  const renamed = await request(app)
    .put(`/api/courses/${course.body.item._id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Computing' })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.body.item.name, 'Computing')
  assert.match(renamed.body.message, /student records are unchanged/)
  const duplicateCourse = await request(app)
    .post('/api/courses')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Data Science' })
  assert.equal(duplicateCourse.status, 201)
  const duplicateRename = await request(app)
    .put(`/api/courses/${course.body.item._id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Data Science' })
  assert.equal(duplicateRename.status, 409)

  const details = await request(app)
    .get(`/api/students/${student.body.student._id}`)
    .set('Authorization', `Bearer ${token}`)
  assert.equal(details.body.student.course, 'Computer Science')
})

test('administrator creation, self-password change, and activity history are protected', async () => {
  const token = await getToken()
  const created = await request(app)
    .post('/api/admins')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Second Admin', email: 'second@example.com', password: 'another-secure-password' })
  assert.equal(created.status, 201)
  assert.equal(created.body.admin.email, 'second@example.com')

  const invalidChange = await request(app)
    .patch('/api/auth/password')
    .set('Authorization', `Bearer ${token}`)
    .send({ currentPassword: 'wrong-password', newPassword: 'a-different-secure-password' })
  assert.equal(invalidChange.status, 403)

  const changed = await request(app)
    .patch('/api/auth/password')
    .set('Authorization', `Bearer ${token}`)
    .send({ currentPassword: credentials.password, newPassword: 'a-different-secure-password' })
  assert.equal(changed.status, 200)

  const expiredSession = await request(app).get('/api/admins').set('Authorization', `Bearer ${token}`)
  assert.equal(expiredSession.status, 401)
  const newLogin = await request(app)
    .post('/api/auth/login')
    .send({ email: credentials.email, password: 'a-different-secure-password' })
  assert.equal(newLogin.status, 200)

  const duplicatePasswordRoute = await request(app)
    .patch('/api/admins/password')
    .set('Authorization', `Bearer ${newLogin.body.token}`)
    .send({ currentPassword: 'a-different-secure-password', newPassword: 'another-secure-password' })
  assert.equal(duplicatePasswordRoute.status, 404)

  const activity = await request(app)
    .get('/api/activity')
    .set('Authorization', `Bearer ${newLogin.body.token}`)
  assert.equal(activity.status, 200)
  assert.ok(activity.body.activities.some((item) => item.action === 'admin.created'))

  const selfDelete = await request(app)
    .delete(`/api/admins/${adminId}`)
    .set('Authorization', `Bearer ${newLogin.body.token}`)
  assert.equal(selfDelete.status, 400)
  const otherAdminDelete = await request(app)
    .delete(`/api/admins/${created.body.admin.id}`)
    .set('Authorization', `Bearer ${newLogin.body.token}`)
  assert.equal(otherAdminDelete.status, 200)
})
