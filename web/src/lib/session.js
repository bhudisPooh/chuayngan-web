// Temporary host session kept in localStorage.
// TODO: replace with LINE Login (OAuth on the API side, httpOnly cookie), then
// getSession() becomes a call to /api/me.
const KEY = 'chuayngan:session'

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY))
  } catch {
    return null
  }
}

export function signInDemo() {
  const s = { name: 'เจ้าภาพทดลอง', via: 'demo', at: Date.now() }
  localStorage.setItem(KEY, JSON.stringify(s))
  return s
}

export function signOut() {
  localStorage.removeItem(KEY)
}
