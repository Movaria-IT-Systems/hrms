// Requests that HR Addon Settings can switch off for the whole company. The server refuses them too.

// The screens that start a new request for time off for overtime. Requests that exist stay readable.
export const TIME_OFF_FOR_OVERTIME_VIEWS = ["CompensatoryLeaveRequestFormView"]

// `setup` is the answer of hr_addon.api.employee_app.get_my_setup. Until it is known, the screen stays closed.
export function isSwitchedOff(viewName, setup) {
	return TIME_OFF_FOR_OVERTIME_VIEWS.includes(viewName) && !setup?.time_off_for_overtime
}
