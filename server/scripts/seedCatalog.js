import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import CatalogItem from '../models/CatalogItem.js'
import Student from '../models/Student.js'

await connectDatabase(process.env.MONGODB_URI)
try {
  const [courses, departments] = await Promise.all([
    Student.distinct('course'),
    Student.distinct('department'),
  ])
  let inserted = 0

  for (const [category, names] of [['courses', courses], ['departments', departments]]) {
    for (const rawName of names.filter((name) => typeof name === 'string' && name.trim())) {
      const name = rawName.trim()
      const result = await CatalogItem.updateOne(
        { category, nameKey: name.toLocaleLowerCase() },
        { $setOnInsert: { category, name, nameKey: name.toLocaleLowerCase() } },
        { upsert: true },
      )
      inserted += result.upsertedCount
    }
  }

  console.log(JSON.stringify({ insertedCatalogItems: inserted }))
} finally {
  await mongoose.disconnect()
}
