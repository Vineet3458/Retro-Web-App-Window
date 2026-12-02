// OS Settings REST API service
import apiClient from './apiClient'

export const settingsApi = {
  getSettings: () => apiClient.get('/settings'),
  updateSettings: (patch) => apiClient.patch('/settings', patch),
  resetSettings: () => apiClient.post('/settings/reset', {}),
}

export default settingsApi
