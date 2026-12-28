<template>
	<BaseLayout>
		<template #body>
			<div class="hr-page">
				<div class="hr-wash" aria-hidden="true"><span></span><span></span><span></span></div>
				<div
					class="hr-wrap mx-auto grid w-full max-w-[75rem] grid-cols-1 items-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12 lg:px-6 lg:py-8"
				>
					<section class="hr-card flex min-w-0 flex-col gap-8 p-5 sm:p-8" :aria-label="__('Leaves')">
						<div class="flex flex-col gap-1">
							<div class="hr-label">{{ dayjs().format("YYYY") }}</div>
							<h1 class="hr-h1 hr-h1-lg">{{ __("Leaves") }}</h1>
						</div>

						<div class="flex flex-wrap items-end justify-between gap-5">
							<div v-if="vacationLeft !== null">
								<div class="hr-label">{{ __("Vacation left") }}</div>
								<div class="flex items-baseline gap-2.5">
									<span class="hr-big">{{ vacationLeft }}</span>
									<span class="hr-muted text-lg">{{ __("days") }}</span>
								</div>
							</div>
							<div class="flex flex-wrap gap-2">
								<button type="button" class="hr-btn hr-btn-primary hr-btn-lg" @click="sheetOpen = true">
									<FeatherIcon name="plus" class="h-[18px] w-[18px]" />
									{{ __("Request leave") }}
								</button>
								<router-link :to="{ name: 'TeamCalendarView' }" class="hr-btn hr-btn-outline hr-btn-lg">
									<FeatherIcon name="users" class="h-[18px] w-[18px]" />
									{{ __("Team calendar") }}
								</router-link>
							</div>
						</div>

						<div v-if="balances.length" class="flex flex-col gap-4">
							<h2 class="hr-h2">{{ __("Balance") }}</h2>
							<div v-for="row in balances" :key="row.type" class="flex flex-col gap-1.5">
								<div class="flex items-baseline justify-between gap-3">
									<span class="truncate text-[15px]">{{ row.label }}</span>
									<span class="hr-muted whitespace-nowrap text-sm tabular-nums">
										{{ __("{0} of {1} left", [row.left, row.allocated]) }}
									</span>
								</div>
								<div class="hr-bar"><span :style="{ width: `${row.percent}%` }"></span></div>
							</div>
						</div>
						<p v-else-if="leaveBalance.data" class="hr-note">
							<FeatherIcon name="info" class="h-4 w-4 shrink-0" aria-hidden="true" />
							<span>{{ __("No leave is allocated to you yet. Ask HR if that looks wrong.") }}</span>
						</p>

						<div class="flex flex-col gap-3">
							<div class="flex items-center justify-between gap-3">
								<h2 class="hr-h2">{{ __("Your requests") }}</h2>
								<router-link :to="{ name: 'LeaveApplicationListView' }" class="hr-btn">
									{{ __("All") }}
									<FeatherIcon name="arrow-right" class="h-4 w-4" />
								</router-link>
							</div>
							<div v-if="!requests.length" class="hr-muted text-sm">{{ __("You have no leave requests yet.") }}</div>
							<router-link
								v-for="leave in requests"
								:key="leave.name"
								:to="{ name: 'LeaveApplicationDetailView', params: { id: leave.name } }"
								class="lv-row"
							>
								<span class="tt-dot" :class="[`k-${leave.kind}`, leave.status === 'Open' && 'is-pending']" aria-hidden="true"></span>
								<span class="flex min-w-0 grow flex-col">
									<span class="truncate text-[15px]">{{ leave.leave_type }}</span>
									<span class="hr-muted text-[13px] tabular-nums">{{ leave.when }}</span>
								</span>
								<span class="lv-status" :class="`is-${leave.status.toLowerCase()}`">{{ leave.statusLabel }}</span>
								<FeatherIcon name="chevron-right" class="hr-muted h-4 w-4 shrink-0" />
							</router-link>
						</div>
					</section>

					<section class="hr-card flex min-w-0 flex-col gap-3 p-5 sm:p-6" :aria-label="__('Public holidays')">
						<h2 class="hr-h2">{{ __("Public holidays") }}</h2>
						<div v-if="!upcomingHolidays.length" class="hr-muted text-sm">{{ __("No more holidays this year.") }}</div>
						<div v-for="holiday in upcomingHolidays" :key="holiday.holiday_date" class="lv-holiday">
							<span class="tc-agenda-date">
								<span class="tc-agenda-weekday">{{ dayjs(holiday.holiday_date).format("MMM") }}</span>
								<span class="tc-agenda-num">{{ dayjs(holiday.holiday_date).format("D") }}</span>
							</span>
							<span class="flex min-w-0 flex-col">
								<span class="truncate text-[15px]">{{ holiday.description }}</span>
								<span class="hr-muted text-[13px]">{{ dayjs(holiday.holiday_date).format("dddd") }}</span>
							</span>
						</div>
					</section>
				</div>
			</div>
		</template>
		<template #overlay>
			<RequestSheet :open="sheetOpen" @close="sheetOpen = false" @saved="onSaved" />
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, ref } from "vue"
import { createResource, FeatherIcon } from "frappe-ui"
import { onIonViewWillEnter } from "@ionic/vue"

import BaseLayout from "@/components/BaseLayout.vue"
import RequestSheet from "@/components/RequestSheet.vue"
import { leaveBalance, myLeaves, vacationDaysLeft } from "@/data/leaves"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const employee = inject("$employee")

const ILLNESS = /sick|illness|krank|maladie|medical/i

const STATUS_LABELS = {
	Open: __("Waiting"),
	Approved: __("Approved"),
	Rejected: __("Rejected"),
	Cancelled: __("Cancelled"),
}

const vacationLeft = computed(() => vacationDaysLeft(leaveBalance.data))

const balances = computed(() =>
	Object.entries(leaveBalance.data || {}).map(([type, info]) => {
		const allocated = Number(info.allocated_leaves || 0)
		const left = Number(info.balance_leaves || 0)
		return {
			type,
			label: __(type, null, "Leave Type"),
			allocated: Number.isInteger(allocated) ? allocated : allocated.toFixed(1),
			left: Number.isInteger(left) ? left : left.toFixed(1),
			percent: allocated ? Math.max(0, Math.min(100, Math.round((left / allocated) * 100))) : 0,
		}
	})
)

const requests = computed(() =>
	(myLeaves.data || []).slice(0, 6).map((leave) => {
		const start = dayjs(leave.from_date)
		const end = dayjs(leave.to_date)
		const days = Number(leave.total_leave_days || 0)
		const range = leave.from_date === leave.to_date
			? start.format("ddd D MMM")
			: `${start.format(start.isSame(end, "month") ? "D" : "D MMM")}–${end.format("D MMM YYYY")}`
		const status = leave.status || "Open"
		return {
			...leave,
			status,
			statusLabel: STATUS_LABELS[status] || __(status),
			kind: ILLNESS.test(leave.leave_type || "") ? "sick" : "leave",
			when: days ? `${range} · ${days === 1 ? __("1 day") : __("{0} days", [days])}` : range,
		}
	})
)

const holidays = createResource({
	url: "hrms.api.get_holidays_for_employee",
	params: { employee: employee.data.name },
	auto: true,
})

const upcomingHolidays = computed(() =>
	(holidays.data || []).filter((holiday) => dayjs(holiday.holiday_date).isAfter(dayjs(), "day")).slice(0, 6)
)

const sheetOpen = ref(false)

function onSaved() {
	sheetOpen.value = false
	myLeaves.reload()
	leaveBalance.reload()
}

onIonViewWillEnter(() => {
	myLeaves.reload()
	leaveBalance.reload()
})
</script>
