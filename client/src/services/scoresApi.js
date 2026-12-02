// Minesweeper High Scores REST API service
import apiClient from './apiClient'

export const scoresApi = {
  getScores: ({ difficulty, limit = 10, game = 'minesweeper' } = {}) =>
    apiClient.get('/scores', { query: { difficulty, limit, game } }),

  submitScore: (payload) => apiClient.post('/scores', payload),
}

export default scoresApi
