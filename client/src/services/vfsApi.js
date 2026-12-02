// Virtual File System REST API service
import apiClient from './apiClient'

export const vfsApi = {
  getTree: () => apiClient.get('/vfs/tree'),

  listNodes: ({ parentId, path, trashed } = {}) =>
    apiClient.get('/vfs/nodes', {
      query: {
        parentId,
        path,
        trashed: trashed === undefined ? undefined : String(Boolean(trashed)),
      },
    }),

  getNode: (id) => apiClient.get(`/vfs/nodes/${encodeURIComponent(id)}`),

  resolvePath: (path) => apiClient.get('/vfs/resolve', { query: { path } }),

  createNode: (payload) => apiClient.post('/vfs/nodes', payload),

  updateNode: (id, payload) => apiClient.put(`/vfs/nodes/${encodeURIComponent(id)}`, payload),

  deleteNode: (id, { permanent = false } = {}) =>
    apiClient.delete(`/vfs/nodes/${encodeURIComponent(id)}`, {
      query: permanent ? { permanent: 'true' } : undefined,
    }),

  restoreNode: (id) => apiClient.post(`/vfs/nodes/${encodeURIComponent(id)}/restore`, {}),

  emptyRecycleBin: () => apiClient.delete('/vfs/recycle-bin'),
}

export default vfsApi
