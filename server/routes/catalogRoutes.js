import { Router } from 'express'
import CatalogItem from '../models/CatalogItem.js'
import { requireAdmin } from '../middleware/requireAdmin.js'
import HttpError from '../utils/httpError.js'
import mongoose from 'mongoose'
import { recordActivity } from '../utils/recordActivity.js'

function createCategoryRouter(category) {
  const router = Router()
  router.use(requireAdmin)

  router.get('/', async (req, res) => {
    const items = await CatalogItem.find({ category }).select('name createdAt').sort({ name: 1 })
    res.json({ items })
  })

  router.post('/', async (req, res) => {
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.name !== 'string') {
      throw new HttpError(400, 'A name is required.')
    }
    if (Object.keys(body).some((key) => key !== 'name')) {
      throw new HttpError(400, 'Only the name field is allowed.')
    }

    const name = body.name.trim()
    if (!name || name.length > 100) {
      throw new HttpError(400, 'Name must be between 1 and 100 characters.')
    }

    try {
      const item = await CatalogItem.create({ category, name, nameKey: name.toLocaleLowerCase() })
      await recordActivity(req, {
        action: 'catalog.created',
        targetType: category,
        targetId: item.id,
        summary: `Added ${category === 'courses' ? 'course' : 'department'} "${item.name}" to the catalog.`,
      })
      res.status(201).json({ item })
    } catch (error) {
      if (error.code !== 11000) throw error
      throw new HttpError(409, `A ${category === 'courses' ? 'course' : 'department'} with this name already exists.`)
    }
  })

  router.put('/:id', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw new HttpError(400, 'Catalog item ID is invalid.')
    }
    const body = req.body
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.name !== 'string') {
      throw new HttpError(400, 'A name is required.')
    }
    if (Object.keys(body).some((key) => key !== 'name')) {
      throw new HttpError(400, 'Only the name field is allowed.')
    }
    const name = body.name.trim()
    if (!name || name.length > 100) {
      throw new HttpError(400, 'Name must be between 1 and 100 characters.')
    }

    const current = await CatalogItem.findOne({ _id: req.params.id, category })
    if (!current) throw new HttpError(404, 'Catalog item was not found.')
    try {
      const item = await CatalogItem.findOneAndUpdate(
        { _id: req.params.id, category },
        { $set: { name, nameKey: name.toLocaleLowerCase() } },
        { new: true, runValidators: true },
      )
      if (!item) throw new HttpError(404, 'Catalog item was not found.')
      await recordActivity(req, {
        action: 'catalog.renamed',
        targetType: category,
        targetId: item.id,
        summary: `Renamed ${category === 'courses' ? 'course' : 'department'} "${current.name}" to "${item.name}". Existing student records are unchanged.`,
      })
      res.json({
        item,
        message: 'Catalog name updated. Existing student records are unchanged.',
      })
    } catch (error) {
      if (error.code !== 11000) throw error
      throw new HttpError(409, `A ${category === 'courses' ? 'course' : 'department'} with this name already exists.`)
    }
  })

  router.delete('/:id', async (req, res) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      throw new HttpError(400, 'Catalog item ID is invalid.')
    }
    const item = await CatalogItem.findOneAndDelete({ _id: req.params.id, category })
    if (!item) throw new HttpError(404, 'Catalog item was not found.')
    await recordActivity(req, {
      action: 'catalog.deleted',
      targetType: category,
      targetId: item.id,
      summary: `Removed ${category === 'courses' ? 'course' : 'department'} "${item.name}" from the catalog.`,
    })
    res.json({
      message: `${category === 'courses' ? 'Course' : 'Department'} removed from the catalog. Existing student records are unchanged.`,
    })
  })

  return router
}

export default createCategoryRouter
