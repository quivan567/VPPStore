// Chatbox goi backend that (Spring AI + Gemini + RAG)
// Neu backend khong chay / loi mang -> ChatWidget tu dong dung che do tim kiem noi bo (localSearch.js).
import axios from 'axios'

const http = axios.create({ baseURL: '', timeout: 45000, headers: { 'Content-Type': 'application/json' } })

export const chatApi = {
  send: (message, conversationId) =>
    http.post('/api/chat', { message, conversationId }).then((r) => r.data),
  status: () => http.get('/api/chat/status', { timeout: 5000 }).then((r) => r.data),
  reset: (conversationId) => http.delete(`/api/chat/${conversationId}`).catch(() => {}),
}
