async function request(path, body) {
  const res = await fetch(`/api/auth${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = Array.isArray(data.detail)
      ? 'Check your name, email and password (minimum 8 characters).'
      : data.detail || 'Cannot reach the server. Is the backend running?'
    throw Object.assign(new Error(message), { status: res.status })
  }
  return data
}

export const getMe = () => request('/me')
export const login = (email, password) => request('/login', { email, password })
export const register = (name, email, password) =>
  request('/register', { name, email, password })
export const logout = () => request('/logout', null)
export const forgotPassword = (email) => request('/forgot', { email })
export const resetPassword = (token, password) => request('/reset', { token, password })
export const updateProfile = (name) => request('/profile', { name })
export const changePassword = (current, next) => request('/password', { current, new: next })
