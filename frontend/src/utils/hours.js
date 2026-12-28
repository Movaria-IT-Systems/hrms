export function formatHours(value) {
	return `${Number(value || 0).toFixed(2)} h`
}

export function formatBalance(value) {
	const hours = Number(value || 0)
	const sign = hours > 0 ? "+" : hours < 0 ? "−" : ""
	return `${sign}${Math.abs(hours).toFixed(2)} h`
}

// 4 or 4.5, never 4.0
export function formatDays(value) {
	return String(Math.round(Number(value || 0) * 10) / 10)
}
