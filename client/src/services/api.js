import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sms_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401
      && window.location.pathname !== '/login'
      && localStorage.getItem('sms_token')
    ) {
      window.dispatchEvent(new Event('sms:session-expired'))
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials, { timeout: 15000 }),
  changePassword: (passwords) => api.patch('/auth/password', passwords),
}

export const adminsApi = {
  getAll: () => api.get('/admins'),
  create: (admin) => api.post('/admins', admin),
  delete: (id) => api.delete(`/admins/${id}`),
}

export const activityApi = {
  getAll: (params) => api.get('/activity', { params }),
}

export const dashboardApi = {
  getStats: (config) => api.get('/dashboard/stats', config),
  getRecentStudents: (config) => api.get('/dashboard/recent-students', config),
}

export const studentsApi = {
  getAll: (params) => api.get('/students', { params }),
  getOptions: () => api.get('/students/options'),
  getById: (id) => api.get(`/students/${id}`),
  create: (student) => api.post('/students', student),
  update: (id, student) => api.put(`/students/${id}`, student),
  export: (params) => api.get('/students/export', { params, responseType: 'blob' }),
  updateManyStatus: (studentIds, status) => api.patch('/students/bulk/status', { studentIds, status }),
  archiveMany: (studentIds) => api.patch('/students/bulk/archive', { studentIds }),
  previewImport: (records) => api.post('/students/import/preview', { records }),
  import: (records) => api.post('/students/import', { records }),
  archive: (id) => api.patch(`/students/${id}/archive`),
  restore: (id) => api.patch(`/students/${id}/restore`),
  delete: (id) => api.delete(`/students/${id}`),
}

export const catalogApi = {
  get: (category) => api.get(`/${category}`),
  create: (category, name) => api.post(`/${category}`, { name }),
  update: (category, id, name) => api.put(`/${category}/${id}`, { name }),
  delete: (category, id) => api.delete(`/${category}/${id}`),
}
