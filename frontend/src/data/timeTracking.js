import { computed } from "vue"
import { createResource } from "frappe-ui"

// HR turns time tracking on or off per employee (Employee → Time Tracking).
export const setup = createResource({
	url: "hr_addon.api.employee_app.get_my_setup",
	cache: "hr_addon:setup",
})

// null until known, so nothing about hours flashes up for people who do not track time.
export const tracksTime = computed(() => {
	if (setup.data) return Boolean(setup.data.time_tracking)
	return setup.error ? true : null
})

// Screens that only make sense with check-ins.
export const TIME_TRACKING_VIEWS = [
	"WorkdayListView",
	"WorkdayDayView",
	"EmployeeCheckinListView",
	"ProjectHoursView",
]

let request = null
export function loadSetup() {
	request ||= setup.fetch().catch(() => null)
	return request
}
