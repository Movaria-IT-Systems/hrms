<template>
	<BaseLayout>
		<template #body>
			<div class="hr-page">
				<div class="hr-wash" aria-hidden="true"><span></span><span></span><span></span></div>
				<div
					class="hr-wrap mx-auto grid w-full max-w-[75rem] grid-cols-1 items-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12 lg:px-6 lg:py-8"
				>
					<section class="hr-card flex min-w-0 flex-col gap-9 p-5 sm:p-8" :aria-label="__('Your day')">
						<CheckInPanel ref="checkinPanel" @changed="refreshHours">
							<template #today>
								<div class="hr-label">{{ __("Today") }}</div>
								<div class="flex items-baseline gap-2.5">
									<span class="hr-big">{{ Number(summary.data?.today_actual || 0).toFixed(2) }}</span>
									<span class="hr-muted text-lg">{{ __("of {0}", [formatHours(summary.data?.today_target)]) }}</span>
								</div>
							</template>
							<template #bar>
								<div
									class="hr-bar"
									role="progressbar"
									:aria-valuenow="todayPercent"
									aria-valuemin="0"
									aria-valuemax="100"
									:aria-label="__('Today')"
								>
									<span :style="{ width: `${todayPercent}%` }"></span>
								</div>
							</template>
						</CheckInPanel>
						<HoursSummary :summary="summary.data" />
						<WeekStrip ref="week" :missing-days="Number(summary.data?.missing_days || 0)" />
					</section>
					<QuickLinks :groups="quickLinkGroups" :title="__('Quick Links')" />
				</div>
			</div>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, markRaw, onBeforeUnmount, ref } from "vue"
import { onIonViewWillEnter, onIonViewWillLeave } from "@ionic/vue"
import { createResource } from "frappe-ui"

import CheckInPanel from "@/components/CheckInPanel.vue"
import HoursSummary from "@/components/HoursSummary.vue"
import WeekStrip from "@/components/WeekStrip.vue"
import { formatHours } from "@/utils/hours"
import QuickLinks from "@/components/QuickLinks.vue"
import BaseLayout from "@/components/BaseLayout.vue"
import AttendanceIcon from "@/components/icons/AttendanceIcon.vue"
import ShiftIcon from "@/components/icons/ShiftIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import ExpenseIcon from "@/components/icons/ExpenseIcon.vue"
import EmployeeAdvanceIcon from "@/components/icons/EmployeeAdvanceIcon.vue"
import SalaryIcon from "@/components/icons/SalaryIcon.vue"
import TeamIcon from "@/components/icons/TeamIcon.vue"
import ProjectIcon from "@/components/icons/ProjectIcon.vue"
import InsightsIcon from "@/components/icons/InsightsIcon.vue"
import OrganigramIcon from "@/components/icons/OrganigramIcon.vue"
import GuideIcon from "@/components/icons/GuideIcon.vue"
import { typeBadges } from "@/utils/dayKinds"

const __ = inject("$translate")
const week = ref(null)
const checkinPanel = ref(null)
let refreshTimer = null

const pendingApprovals = createResource({
	url: "hr_addon.api.approvals.get_pending_requests",
	auto: true,
})

const myRequests = createResource({
	url: "hr_addon.api.my_requests.get_my_requests",
	auto: true,
})

const summary = createResource({
	url: "hr_addon.api.employee_app.get_my_hours_summary",
	auto: true,
})

const todayPercent = computed(() => {
	const target = Number(summary.data?.today_target || 0)
	if (!target) return 0
	return Math.min(100, Math.round((Number(summary.data?.today_actual || 0) / target) * 100))
})

function refreshHours() {
	summary.reload()
	week.value?.reload()
	pendingApprovals.reload()
	myRequests.reload()
}

// Punches also come from the terminal and other devices, and the live socket
// drops while the phone sleeps. Reload the check-in state with everything else.
function refreshAll() {
	checkinPanel.value?.reload()
	refreshHours()
}

function onVisible() {
	if (document.visibilityState === "visible") refreshAll()
}

onIonViewWillEnter(() => {
	refreshAll()
	document.removeEventListener("visibilitychange", onVisible)
	document.addEventListener("visibilitychange", onVisible)
	clearInterval(refreshTimer)
	refreshTimer = setInterval(() => {
		if (document.visibilityState !== "hidden") refreshAll()
	}, 60_000)
})

onIonViewWillLeave(() => {
	document.removeEventListener("visibilitychange", onVisible)
	clearInterval(refreshTimer)
	refreshTimer = null
})

onBeforeUnmount(() => {
	document.removeEventListener("visibilitychange", onVisible)
	clearInterval(refreshTimer)
})

const quickLinks = computed(() => [
	{
		icon: markRaw(LeaveIcon),
		title: __("My requests"),
		route: "MyRequestsView",
		badges: typeBadges((myRequests.data || []).filter((row) => row.editable)),
	},
	{
		icon: markRaw(LeaveIcon),
		title: __("Approvals"),
		route: "ApprovalsView",
		badges: typeBadges(pendingApprovals.data || []),
	},
	{
		icon: markRaw(TeamIcon),
		title: __("Team Calendar"),
		route: "TeamCalendarView",
	},
	{
		icon: markRaw(InsightsIcon),
		title: __("Insights"),
		route: "InsightsView",
	},
	{
		icon: markRaw(ProjectIcon),
		title: __("Project hours"),
		route: "ProjectHoursView",
	},
	{
		icon: markRaw(LeaveIcon),
		title: __("Request Leave"),
		route: "LeaveApplicationFormView",
	},
	{
		icon: markRaw(AttendanceIcon),
		title: __("Request Attendance"),
		route: "AttendanceRequestFormView",
	},
	{
		icon: markRaw(ShiftIcon),
		title: __("Request a Shift"),
		route: "ShiftRequestFormView",
	},
	{
		icon: markRaw(ExpenseIcon),
		title: __("Claim an Expense"),
		route: "ExpenseClaimFormView",
	},
	{
		icon: markRaw(EmployeeAdvanceIcon),
		title: __("Request an Advance"),
		route: "EmployeeAdvanceFormView",
	},
	{
		icon: markRaw(SalaryIcon),
		title: __("View Salary Slips"),
		route: "SalarySlipsDashboard",
	},
	{
		icon: markRaw(OrganigramIcon),
		title: __("Organigram"),
		route: "OrganigramView",
		beta: true,
	},
	{
		icon: markRaw(GuideIcon),
		title: __("How this app works"),
		route: "GuideView",
	},
])

const GROUPS = [
	{ title: "Overview", routes: ["MyRequestsView", "ApprovalsView", "TeamCalendarView", "InsightsView", "ProjectHoursView"] },
	{
		title: "Requests",
		routes: [
			"LeaveApplicationFormView",
			"AttendanceRequestFormView",
			"ShiftRequestFormView",
			"ExpenseClaimFormView",
			"EmployeeAdvanceFormView",
		],
	},
	{ title: "More", routes: ["SalarySlipsDashboard", "OrganigramView", "GuideView"] },
]

const quickLinkGroups = computed(() =>
	GROUPS.map((group) => ({
		title: __(group.title),
		items: quickLinks.value.filter((link) => group.routes.includes(link.route)),
	}))
)
</script>
