async function request(path, options) {
  const response = await fetch(`/api${path}`, options).catch(() => {
    throw new Error('Cannot reach the server.')
  })
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(data?.detail || `Request failed (${response.status}). Is the backend running?`)
  }
  return data
}

export const listDocuments = () => request('/documents')

export const deleteDocument = (id) => request(`/documents/${id}`, { method: 'DELETE' })

export function uploadDocument(file) {
  const body = new FormData()
  body.append('file', file)
  return request('/documents/upload', { method: 'POST', body })
}

export const listTrash = () => request('/documents/trash')
export const restoreDocument = (id) => request(`/documents/${id}/restore`, { method: 'POST' })
export const purgeDocument = (id) => request(`/documents/${id}/permanent`, { method: 'DELETE' })
export const emptyTrash = () => request('/documents/trash/empty', { method: 'DELETE' })

export const renameDocument = (id, name) =>
  request(`/documents/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  })
