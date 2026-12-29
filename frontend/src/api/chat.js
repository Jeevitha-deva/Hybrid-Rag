async function request(path, options) {
  let res
  try {
    res = await fetch(`/api/chat${path}`, options)
  } catch {
    throw new Error('Cannot reach the server.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed.')
  }
  return data
}

export function askQuestion(question, conversationId, general, documentIds, extra = {}) {
  return request('/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, conversation_id: conversationId, general, document_ids: documentIds, regenerate: extra.regenerate, request_id: extra.requestId }),
  })
}

export function listConversations() {
  return request('/conversations')
}

export async function getConversation(id) {
  const data = await request(`/conversations/${id}`)
  return Array.isArray(data) ? data : data.messages
}

export function deleteConversation(id) {
  return request(`/conversations/${id}`, { method: 'DELETE' })
}




export const stopQuestion = (id) => request(`/stop/${id}`, { method: 'POST' })

export const renameConversation = (id, title) =>
  request(`/conversations/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  })
