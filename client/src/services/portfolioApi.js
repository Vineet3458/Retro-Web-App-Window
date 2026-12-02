// Portfolio & Contact/Guestbook Messages REST API service
import apiClient from './apiClient'

export const portfolioApi = {
  getPortfolio: () => apiClient.get('/portfolio'),

  updatePortfolio: (payload, adminPin) =>
    apiClient.put('/portfolio', payload, {
      headers: adminPin ? { 'x-admin-pin': adminPin } : {},
    }),

  getMessages: ({ channel, limit, unreadOnly } = {}) =>
    apiClient.get('/messages', {
      query: {
        channel,
        limit,
        unreadOnly: unreadOnly === undefined ? undefined : String(Boolean(unreadOnly)),
      },
    }),

  sendMessage: (payload) => apiClient.post('/messages', payload),

  markMessageRead: (id, isRead = true) =>
    apiClient.patch(`/messages/${encodeURIComponent(id)}/read`, { isRead }),

  deleteMessage: (id, adminPin) =>
    apiClient.delete(`/messages/${encodeURIComponent(id)}`, {
      headers: adminPin ? { 'x-admin-pin': adminPin } : {},
    }),
}

export default portfolioApi
