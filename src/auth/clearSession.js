// Signs the ERP out on this browser: removes everything the ERP keeps in localStorage.
// The HR phone app (/m/) lives on the same site and shares this storage. Its entries start with "apohr." and are
// kept, so signing out of the ERP (or an expired ERP session) does not sign a worker out of the phone app.
const PHONE_APP_PREFIX = 'apohr.'

export function clearErpStorage() {
  try {
    Object.keys(localStorage)
      .filter(key => !key.startsWith(PHONE_APP_PREFIX))
      .forEach(key => localStorage.removeItem(key))
  } catch {
    // storage blocked (private mode etc.) - nothing to clear
  }
}
