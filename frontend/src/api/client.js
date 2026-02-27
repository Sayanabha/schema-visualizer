import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api`
    : '/api'
})
// rest of file stays the same...
export const getConnections = () => api.get('/connections')
export const createConnection = (data) => api.post('/connections', data)
export const deleteConnection = (id) => api.delete(`/connections/${id}`)
export const extractSchema = (id) => api.get(`/schema/${id}/extract`)
export const saveSnapshot = (id, label) => api.post(`/schema/${id}/snapshot`, { label })
export const diffSnapshots = (aId, bId) => api.get(`/schema/diff/${aId}/${bId}`)
export const getSnapshots = (connectionId) => api.get(`/snapshot/${connectionId}`)
export const deleteSnapshot = (id) => api.delete(`/snapshot/${id}`)
export const getSnapshotSchema = (id) => api.get(`/snapshot/${id}/schema`)

// CRUD operations
export const createTable = (connId, data) => api.post(`/crud/${connId}/table/create`, data)
export const dropTable = (connId, tableName) => api.delete(`/crud/${connId}/table/${tableName}`)
export const renameTable = (connId, tableName, newName) => api.put(`/crud/${connId}/table/${tableName}/rename`, { newName })

export const addColumn = (connId, tableName, data) => api.post(`/crud/${connId}/table/${tableName}/column/add`, data)
export const dropColumn = (connId, tableName, columnName) => api.delete(`/crud/${connId}/table/${tableName}/column/${columnName}`)
export const renameColumn = (connId, tableName, columnName, newName) => api.put(`/crud/${connId}/table/${tableName}/column/${columnName}/rename`, { newName })
export const changeColumnType = (connId, tableName, columnName, newType) => api.put(`/crud/${connId}/table/${tableName}/column/${columnName}/type`, { newType })
export const setNullable = (connId, tableName, columnName, isNullable) => api.put(`/crud/${connId}/table/${tableName}/column/${columnName}/nullable`, { isNullable })

export const addForeignKey = (connId, tableName, data) => api.post(`/crud/${connId}/table/${tableName}/foreignkey/add`, data)
export const dropForeignKey = (connId, tableName, constraintName) => api.delete(`/crud/${connId}/table/${tableName}/foreignkey/${constraintName}`)