// Quick login (badge or phone) comes from the mph app on the same site: /quick-login.
// A device an administrator registered for it carries the script-readable cookie
// mph_quick_login=1. On such a device the HR app offers quick login and returns to
// it after a logout, as Desk does.

export const QUICK_LOGIN_URL = `/quick-login?redirect-to=${encodeURIComponent("/hrms")}`

export function isQuickLoginDevice() {
	return /(?:^|;\s*)mph_quick_login=1(?:;|$)/.test(document.cookie)
}
