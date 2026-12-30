// The gesture hint is shown until the first decision ever made on this device.
const KEY = 'bitee.swipeHintSeen'

export function isSwipeHintSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function markSwipeHintSeen(): void {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Unavailable storage: the hint shows again next time.
  }
}
