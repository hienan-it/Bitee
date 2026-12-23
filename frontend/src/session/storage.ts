// The solo session survives a reload: its code and member token live in localStorage (ADR 006).

export interface StoredSession {
  code: string
  memberId: number
  memberToken: string
}

const KEY = 'bitee.session'

export function loadSession(): StoredSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<StoredSession> | null
    if (
      typeof value?.code === 'string' &&
      typeof value.memberId === 'number' &&
      typeof value.memberToken === 'string'
    ) {
      return { code: value.code, memberId: value.memberId, memberToken: value.memberToken }
    }
  } catch {
    // Corrupt or unavailable storage: start fresh.
  }
  return null
}

export function saveSession(session: StoredSession): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(session))
  } catch {
    // Private mode or full storage: the session still works, it just won't survive a reload.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to clear.
  }
}
