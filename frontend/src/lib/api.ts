const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'
const TOKEN_KEY = 'token'

export type Role = 'trainer' | 'client'

export interface User {
  id: number
  full_name: string
  email: string
  role: Role
  time_zone: string
}

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  status: number
  messages: string[]
  constructor(status: number, messages: string[]) {
    super(messages.join(', '))
    this.status = status
    this.messages = messages
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const messages: string[] = data.errors ?? (data.error ? [data.error] : ['Something went wrong'])
    throw new ApiError(res.status, messages)
  }
  return data as T
}

export interface AuthResponse {
  token: string
  user: User
}

export const signup = (body: Record<string, string>) =>
  api<AuthResponse>('/api/v1/auth/signup', { method: 'POST', body: JSON.stringify(body) })

export const login = (body: { email: string; password: string }) =>
  api<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: JSON.stringify(body) })

export const me = () => api<{ user: User }>('/api/v1/auth/me')
