import { BookOpen, Building2, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import { CatalogListSkeleton } from '../components/feedback/Skeletons.jsx'
import { catalogApi } from '../services/api.js'
import { useToast } from '../hooks/useToast.js'

const catalogDetails = {
  courses: {
    label: 'Course',
    plural: 'Courses',
    description: 'Manage the courses available to students across your campus.',
    icon: BookOpen,
  },
  departments: {
    label: 'Department',
    plural: 'Departments',
    description: 'Organize the departments students can be enrolled in.',
    icon: Building2,
  },
}

function CatalogManagement({ category }) {
  const { showToast } = useToast()
  const details = catalogDetails[category]
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [loadedCategory, setLoadedCategory] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [itemToDelete, setItemToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [editingItemId, setEditingItemId] = useState('')
  const [editingName, setEditingName] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const requestSequence = useRef(0)
  const Icon = details.icon
  const loading = refreshing || loadedCategory !== category

  const loadItems = useCallback(async () => {
    const requestId = ++requestSequence.current
    try {
      const { data } = await catalogApi.get(category)
      if (requestId === requestSequence.current) {
        setLoadError('')
        setError('')
        setItems(Array.isArray(data.items) ? data.items : [])
      }
    } catch (requestError) {
      if (requestId === requestSequence.current) {
        const message = requestError.response?.data?.message || `Unable to load ${details.plural.toLowerCase()}.`
        setLoadError(message)
        showToast({ type: 'error', message })
      }
    } finally {
      if (requestId === requestSequence.current) {
        setLoadedCategory(category)
        setRefreshing(false)
      }
    }
  }, [category, details.plural, showToast])

  useEffect(() => {
    let active = true
    Promise.resolve().then(() => {
      if (active) loadItems()
    })
    return () => {
      active = false
      requestSequence.current += 1
    }
  }, [loadItems])

  async function addItem(event) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    setSubmitting(true)
    setError('')
    try {
      await catalogApi.create(category, trimmedName)
      setName('')
      showToast({ type: 'success', message: `${details.label} added successfully.` })
      await loadItems()
    } catch (requestError) {
      const message = requestError.response?.data?.message || `Unable to add this ${details.label.toLowerCase()}.`
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setSubmitting(false)
    }
  }

  async function removeItem() {
    if (!itemToDelete) return
    setDeleting(true)
    try {
      await catalogApi.delete(category, itemToDelete._id)
      showToast({ type: 'success', message: `${details.label} deleted successfully.` })
      setItemToDelete(null)
      await loadItems()
    } catch (requestError) {
      const message = requestError.response?.data?.message || `Unable to delete this ${details.label.toLowerCase()}.`
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setDeleting(false)
    }
  }

  async function saveEdit(event) {
    event.preventDefault()
    const item = items.find((entry) => entry._id === editingItemId)
    if (!item || !editingName.trim()) return
    setSavingEdit(true)
    try {
      const { data } = await catalogApi.update(category, editingItemId, editingName.trim())
      setItems((current) => current.map((entry) => entry._id === editingItemId ? data.item : entry))
      setEditingItemId('')
      setEditingName('')
      showToast({ type: 'success', message: `${details.label} renamed successfully.` })
    } catch (requestError) {
      const message = requestError.response?.data?.message || `Unable to rename this ${details.label.toLowerCase()}.`
      setError(message)
      showToast({ type: 'error', message })
    } finally {
      setSavingEdit(false)
    }
  }

  return (
    <div className="catalog-page">
      <div className="page-heading">
        <div>
          <div className="date-label">CAMPUS SETUP</div>
          <h1>{details.plural}</h1>
          <p>{details.description}</p>
        </div>
      </div>

      <div className="catalog-layout">
        <section className="content-card catalog-list-card">
          <div className="catalog-heading">
            <div className="catalog-icon"><Icon size={19} /></div>
            <div>
              <h2>{details.plural}</h2>
              <p>{loading ? 'Loading…' : `${items.length} ${items.length === 1 ? 'item' : 'items'} in your catalog`}</p>
            </div>
          </div>

          {error && <div className="inline-error catalog-error" role="alert">{error}</div>}
          {loading ? <CatalogListSkeleton label={details.plural.toLowerCase()} /> : loadError ? (
            <div className="table-state error-state" role="alert">
              <span>{loadError}</span>
              <button className="button button-secondary" type="button" onClick={() => { setLoadError(''); setRefreshing(true); loadItems() }}>Retry</button>
            </div>
          ) : items.length ? (
            <ul className="catalog-list">
              {items.map((item) => (
                <li className="catalog-row" key={item._id}>
                  <div className="catalog-row-icon"><Icon size={16} /></div>
                  {editingItemId === item._id ? (
                    <form className="catalog-edit-form" onSubmit={saveEdit}>
                      <input aria-label={`Rename ${item.name}`} maxLength={100} value={editingName} onChange={(event) => setEditingName(event.target.value)} required />
                      <button className="row-action" type="submit" aria-label="Save catalog name" disabled={savingEdit}><Check size={15} /></button>
                      <button className="row-action" type="button" aria-label="Cancel rename" onClick={() => setEditingItemId('')} disabled={savingEdit}><X size={15} /></button>
                    </form>
                  ) : (
                    <>
                      <div className="catalog-row-copy">
                        <strong>{item.name}</strong>
                        <span>Added {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(item.createdAt))}</span>
                      </div>
                      <button className="row-action" aria-label={`Edit ${item.name}`} title={`Edit ${item.name}`} onClick={() => { setEditingItemId(item._id); setEditingName(item.name) }}>
                        <Pencil size={15} />
                      </button>
                      <button
                        className="row-action row-action-danger"
                        aria-label={`Delete ${item.name}`}
                        title={`Delete ${item.name}`}
                        onClick={() => setItemToDelete(item)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="table-state empty-state catalog-empty">
              <div className="empty-icon"><Icon size={21} /></div>
              <strong>No {details.plural.toLowerCase()} yet</strong>
              <span>Add the first item using the form.</span>
            </div>
          )}
        </section>

        <aside className="content-card catalog-add-card">
          <div className="catalog-add-icon"><Plus size={19} /></div>
          <h2>Add a {details.label.toLowerCase()}</h2>
          <p>New items become available when adding or editing student records.</p>
          <form className="catalog-add-form" onSubmit={addItem}>
            <label className="form-field" htmlFor="catalog-name">
              <span>{details.label} name</span>
              <input
                autoComplete="off"
                id="catalog-name"
                maxLength={100}
                placeholder={`Enter ${details.label.toLowerCase()} name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </label>
            <button type="submit" className="button button-primary" disabled={submitting || !name.trim()}>
              <Plus size={16} /> {submitting ? 'Adding…' : `Add ${details.label.toLowerCase()}`}
            </button>
          </form>
          <div className="catalog-note">Renaming or removing an item changes the catalog only. Existing student records keep their saved value.</div>
        </aside>
      </div>

      {itemToDelete && (
        <ConfirmDialog
          title={`Remove this ${details.label.toLowerCase()}?`}
          message={`${itemToDelete.name} will no longer be available for new student assignments. Existing student records using it will remain unchanged.`}
          confirmLabel={`Remove ${details.label.toLowerCase()}`}
          busy={deleting}
          onCancel={() => setItemToDelete(null)}
          onConfirm={removeItem}
        />
      )}
    </div>
  )
}

export default CatalogManagement
