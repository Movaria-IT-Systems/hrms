// Saving a punch rebuilds the workday, and Attendance and the overtime ledger
// print desk notes on the way ("no hour variance", "attendance updated").
// They are not failures: the punch is stored, so the phone must not show them.
export function isDeskNote(message) {
	const text = String(message || "")
	return (
		text.includes("hour variance") ||
		text.includes("Overtime Ledger Entry") ||
		/Attendance .+ updated with /.test(text) ||
		/Attendance .+ created/.test(text) ||
		text.includes("SAVEPOINT workday_checkin_sync")
	)
}
