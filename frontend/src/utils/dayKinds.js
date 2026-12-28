// Colours and icons for leave, illness and home office, shared by the
// personal workday calendar and the team calendar.
export const REQUEST_STYLES = {
	leave: {
		solid: "bg-blue-100 text-blue-900 border border-blue-300",
		soft: "bg-blue-50 text-blue-800",
		border: "border-blue-400",
		icon: "sun",
	},
	sick: {
		solid: "bg-red-100 text-red-900 border border-red-300",
		soft: "bg-red-50 text-red-800",
		border: "border-red-400",
		icon: "thermometer",
	},
	home: {
		solid: "bg-purple-100 text-purple-900 border border-purple-300",
		soft: "bg-purple-50 text-purple-800",
		border: "border-purple-400",
		icon: "home",
	},
}

export const KIND_BADGE = {
	leave: "bg-blue-100 text-blue-900",
	sick: "bg-red-100 text-red-900",
	home: "bg-purple-100 text-purple-900",
	all: "bg-gray-200 text-gray-800",
}

const KIND_ORDER = ["leave", "sick", "home"]

export function typeBadges(rows) {
	return KIND_ORDER.map((kind) => ({
		kind,
		count: rows.filter((row) => row.kind === kind).length,
	})).filter((badge) => badge.count > 0)
}

export const PENDING_BORDER = "border-2 border-dashed"

// The request that decides how a day from get_my_workdays looks, or null.
export function requestOnDay(day) {
	const leaveStatuses = ["On Leave", "Pending Leave", "Half Day"]
	if (day.leave && leaveStatuses.includes(day.status)) {
		return {
			kind: day.leave.illness ? "sick" : "leave",
			pending: day.leave.docstatus === 0,
			halfDay: day.status === "Half Day" || Boolean(day.leave.half_day),
		}
	}
	if (day.home_office && !["Missing", "Absent"].includes(day.status)) {
		return {
			kind: "home",
			pending: day.home_office.docstatus === 0,
			halfDay: Boolean(day.home_office.half_day),
		}
	}
	return null
}

export function requestClass(kind, pending) {
	const style = REQUEST_STYLES[kind]
	if (!style) return ""
	return pending ? `${style.soft} ${PENDING_BORDER} ${style.border}` : style.solid
}

const ATTENTION_LABELS = {
	Missing: "No check-in",
	"Missing Checkin": "Check-out missing",
	Absent: "Absent",
}

// How a day from get_my_workdays looks in the workday calendar and the week strip
// on Home. kind is leave, sick, home, holiday, missing, worked, off or open;
// label is untranslated, so the caller passes it through __().
export function dayLook(day) {
	const hours = Number(day.actual_working_hours || 0)
	const request = requestOnDay(day)
	if (request) {
		const name = { leave: "Vacation", sick: "Sick", home: "Home office" }[request.kind]
		return { kind: request.kind, pending: request.pending, halfDay: request.halfDay, label: name, hours }
	}
	if (day.status === "Holiday") return { kind: "holiday", label: "Public holiday", hours }
	if (day.needs_attention) {
		// Home office does not replace the check-in of someone who records time.
		if (day.home_office?.docstatus === 1 && day.status === "Missing") {
			return { kind: "missing", label: "Home office, no check-in", hours }
		}
		return { kind: "missing", label: ATTENTION_LABELS[day.status] || "No check-in", hours }
	}
	if (hours > 0) return { kind: "worked", label: "", hours }
	if (day.status === "Off" || day.status === "Not Workday") return { kind: "off", label: "", hours }
	return { kind: "open", label: "", hours }
}
