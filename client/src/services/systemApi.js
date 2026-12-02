// System health, telemetry, logs, and terminal execution REST API service
import apiClient from './apiClient'

export const systemApi = {
  getHealth: async () => {
    try {
      return await apiClient.get('/health', { timeoutMs: 4000 })
    } catch (err) {
      if (err.status === 404) {
        return apiClient.get('/system/health', { timeoutMs: 4000 })
      }
      throw err
    }
  },

  getTelemetry: () => apiClient.get('/system/telemetry'),

  getLogs: (limit = 30) => apiClient.get('/system/logs', { query: { limit } }),

  execTerminal: (command, cwd = '/C:') =>
    apiClient.post('/system/terminal/exec', { command, cwd }),
}

export default systemApi
