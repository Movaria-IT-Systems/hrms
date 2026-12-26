export function formatHours(value) {
	return `${Number(value || 0).toFixed(2)} h`
}

export function formatBalance(value) {
	const hours = Number(value || 0)
	const sign = hours > 0 ? "+" : hours < 0 ? "−" : ""
	return `${sign}${Math.abs(hours).toFixed(2)} h`
}
