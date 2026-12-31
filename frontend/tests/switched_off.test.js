import assert from "node:assert/strict"
import { test } from "node:test"

import { isSwitchedOff, TIME_OFF_FOR_OVERTIME_VIEWS } from "../src/utils/switchedOff.js"
import leaveRoutes from "../src/router/leaves.js"

test("a new compensatory leave request is closed until HR Addon Settings allows time off for overtime", () => {
	const form = "CompensatoryLeaveRequestFormView"

	assert.equal(isSwitchedOff(form, { time_tracking: true, time_off_for_overtime: false }), true)
	assert.equal(isSwitchedOff(form, { time_tracking: true, time_off_for_overtime: true }), false)
	// Not loaded yet, a failed request, or a server that does not know the switch.
	assert.equal(isSwitchedOff(form, undefined), true)
	assert.equal(isSwitchedOff(form, null), true)
	assert.equal(isSwitchedOff(form, { time_tracking: true }), true)
})

test("requests that exist and every other screen stay open", () => {
	const off = { time_off_for_overtime: false }

	for (const view of [
		"CompensatoryLeaveRequestListView",
		"CompensatoryLeaveRequestDetailView",
		"LeaveApplicationFormView",
		"AttendanceRequestFormView",
		"Home",
	]) {
		assert.equal(isSwitchedOff(view, off), false, view)
	}
})

test("the closed screens are routes of the app", () => {
	const names = leaveRoutes.map((route) => route.name)

	for (const view of TIME_OFF_FOR_OVERTIME_VIEWS) assert.ok(names.includes(view), view)
	// The only route that opens an empty Compensatory Leave Request.
	const forms = leaveRoutes.filter((route) => route.path === "/compensatory-leave-requests/new")
	assert.deepEqual(forms.map((route) => route.name), TIME_OFF_FOR_OVERTIME_VIEWS)
})
