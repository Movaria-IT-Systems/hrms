<template>
	<div class="flex flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-3">
				<h2 class="hr-h2">{{ __("This week") }}</h2>
				<router-link v-if="missingDays" :to="{ name: 'WorkdayListView' }" class="hr-fix-count">
					{{ __("{0} to fix", [missingDays]) }}
				</router-link>
			</div>
			<router-link :to="{ name: 'WorkdayListView' }" class="hr-btn hr-btn-outline">
				<FeatherIcon name="calendar" class="h-4 w-4" />
				{{ __("Workday calendar") }}
			</router-link>
		</div>
		<div class="grid grid-cols-7 gap-1.5">
			<router-link
				v-for="day in week"
				:key="day.date"
				:to="{ name: 'WorkdayDayView', params: { date: day.date } }"
				class="hr-week-day min-h-[52px] sm:min-h-[74px]"
				:class="day.classes"
				:title="day.title"
			>
				<span class="hr-week-date">{{ day.weekday }} {{ day.number }}</span>
				<span class="hr-week-value hidden sm:block">{{ day.value }}</span>
			</router-link>
		</div>
	</div>
</template>

<script setup>
import { computed, inject } from "vue"
import { createResource, FeatherIcon } from "frappe-ui"

import { dayLook } from "@/utils/dayKinds"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const monday = dayjs().subtract((dayjs().day() + 6) % 7, "day").startOf("day")
const sunday = monday.add(6, "day")

// A week can run into the next month: then both months are loaded.
function monthResource(date) {
	return createResource({
		url: "hr_addon.api.employee_app.get_my_workdays",
		params: { year: date.year(), month: date.month() + 1 },
		auto: true,
	})
}

const first = monthResource(monday)
const second = monday.isSame(sunday, "month") ? null : monthResource(sunday)

function reload() {
	first.reload()
	second?.reload()
}

defineProps({
	// Working days this month with no check-in or leave, from get_my_hours_summary.
	missingDays: {
		type: Number,
		default: 0,
	},
})

defineExpose({ reload })

const week = computed(() => {
	const byDate = Object.fromEntries(
		[...(first.data?.days || []), ...(second?.data?.days || [])].map((day) => [day.date, day])
	)
	return Array.from({ length: 7 }, (_, index) => {
		const date = monday.add(index, "day")
		const key = date.format("YYYY-MM-DD")
		const day = byDate[key] || { date: key, status: "Off" }
		const look = dayLook(day)
		const isToday = date.isSame(dayjs(), "day")
		const hours = look.hours ? `${look.hours.toFixed(2)} h` : ""
		const value = look.label ? __(look.label) : hours || (isToday ? "–" : "")
		return {
			date: key,
			weekday: date.format("ddd"),
			number: date.date(),
			value,
			title: `${date.format("dddd, D MMM")}${value ? ` · ${value}` : ""}`,
			classes: [
				["leave", "sick", "home", "holiday"].includes(look.kind) && `k-${look.kind === "holiday" ? "holiday" : look.kind}`,
				look.pending && "is-pending",
				look.kind === "missing" && "is-missing",
				look.kind === "off" && "is-off",
				isToday && !["leave", "sick", "home"].includes(look.kind) && "is-today",
			],
		}
	})
})
</script>
