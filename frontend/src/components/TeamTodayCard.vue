<template>
	<section class="hr-card flex w-full min-w-0 flex-col gap-4 p-5 sm:p-6" :aria-label="__('Team calendar')">
		<div class="flex items-center justify-between gap-3">
			<h2 class="hr-h2 flex items-center gap-2.5">
				<TeamIcon class="h-5 w-5 text-[#1b7aad]" aria-hidden="true" />
				{{ __("Team calendar") }}
			</h2>
			<router-link :to="{ name: 'TeamCalendarView' }" class="hr-btn hr-btn-outline">
				{{ __("Open") }}
				<FeatherIcon name="arrow-right" class="h-4 w-4" />
			</router-link>
		</div>

		<div v-if="team.loading && !team.data" class="hr-muted text-sm">{{ __("Loading") }}</div>
		<template v-else>
			<div class="flex flex-col gap-2">
				<div class="hr-label">{{ __("Away today") }}</div>
				<div v-if="!awayToday.length" class="text-sm">{{ __("Everyone is in today.") }}</div>
				<ul v-else class="flex flex-col gap-1.5">
					<li v-for="row in awayToday.slice(0, 6)" :key="row.employee" class="tt-row">
						<span class="tc-avatar" :class="row.isMe && 'is-me'" aria-hidden="true">{{ row.initials }}</span>
						<span class="min-w-0 grow truncate text-[15px]">{{ row.name }}</span>
						<span class="tt-kind" :class="[`k-${row.kind}`, row.pending && 'is-pending']" :title="row.pending ? __('Waiting for approval') : ''">
							{{ row.label }}
						</span>
					</li>
					<li v-if="awayToday.length > 6" class="hr-muted text-sm">
						{{ __("and {0} more", [awayToday.length - 6]) }}
					</li>
				</ul>
			</div>

			<div v-if="upcoming.length" class="flex flex-col gap-2">
				<div class="hr-label">{{ __("Next two weeks") }}</div>
				<ul class="flex flex-col gap-1.5">
					<li v-for="row in upcoming" :key="`${row.employee}-${row.start}`" class="tt-row">
						<span class="tt-dot" :class="[`k-${row.kind}`, row.pending && 'is-pending']" aria-hidden="true"></span>
						<span class="min-w-0 grow truncate text-[15px]">{{ row.name }}</span>
						<span class="hr-muted whitespace-nowrap text-sm tabular-nums" :title="row.pending ? __('Waiting for approval') : ''">
							{{ row.when }}<template v-if="row.pending"> · {{ __("waiting") }}</template>
						</span>
					</li>
				</ul>
			</div>
		</template>
	</section>
</template>

<script setup>
import { computed, inject } from "vue"
import { createResource, FeatherIcon } from "frappe-ui"

import TeamIcon from "@/components/icons/TeamIcon.vue"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

// Leave and sickness count as away. Home office is shown too, so the card answers "who is in the office".
const AWAY = {
	leave: __("Vacation"),
	sick: __("Sick"),
	home: __("Home office"),
}

function monthResource(date) {
	return createResource({
		url: "hr_addon.api.team_calendar.get_team_calendar",
		params: { year: date.year(), month: date.month() + 1 },
		auto: true,
	})
}

// Two weeks ahead can reach into the next month: then both months are loaded.
const today = dayjs().startOf("day")
const horizon = today.add(14, "day")
const team = monthResource(today)
const nextMonth = today.isSame(horizon, "month") ? null : monthResource(horizon)

function reload() {
	team.reload()
	nextMonth?.reload()
}

defineExpose({ reload })

const members = computed(() => {
	const byEmployee = new Map()
	for (const member of [...(team.data?.members || []), ...(nextMonth?.data?.members || [])]) {
		const known = byEmployee.get(member.employee)
		if (known) known.days = [...known.days, ...member.days]
		else byEmployee.set(member.employee, { ...member, days: [...member.days] })
	}
	return [...byEmployee.values()]
})

function initials(name) {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "?"
	return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase()
}

const todayKey = today.format("YYYY-MM-DD")

const awayToday = computed(() =>
	members.value
		.map((member) => {
			const cell = member.days.find((day) => day.date === todayKey)
			if (!cell || !AWAY[cell.kind]) return null
			return {
				employee: member.employee,
				name: member.is_me ? __("You") : member.employee_name,
				initials: initials(member.employee_name),
				isMe: member.is_me,
				kind: cell.kind,
				pending: cell.pending,
				label: AWAY[cell.kind],
			}
		})
		.filter(Boolean)
		.sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name))
)

// Vacation and sickness that start after today and within two weeks, one line per stretch.
const upcoming = computed(() => {
	const first = today.add(1, "day").format("YYYY-MM-DD")
	const last = horizon.format("YYYY-MM-DD")
	const rows = []
	for (const member of members.value) {
		const days = member.days.filter((day) => day.date >= todayKey).sort((a, b) => a.date.localeCompare(b.date))
		let stretch = null
		for (const day of days) {
			const away = ["leave", "sick"].includes(day.kind)
			if (away && stretch && stretch.kind === day.kind) {
				stretch.end = day.date
				stretch.pending = stretch.pending || day.pending
				continue
			}
			// Weekends and holidays inside a vacation do not end it.
			if (!away && stretch && ["free", "holiday"].includes(day.kind)) continue
			if (stretch) rows.push(stretch)
			stretch = away
				? { employee: member.employee, member, kind: day.kind, start: day.date, end: day.date, pending: day.pending }
				: null
		}
		if (stretch) rows.push(stretch)
	}
	return rows
		.filter((row) => row.start >= first && row.start <= last)
		.sort((a, b) => a.start.localeCompare(b.start))
		.slice(0, 5)
		.map((row) => {
			const start = dayjs(row.start)
			const end = dayjs(row.end)
			const when = row.start === row.end
				? start.format("ddd D MMM")
				: `${start.format(start.isSame(end, "month") ? "D" : "D MMM")}–${end.format("D MMM")}`
			return { ...row, name: row.member.is_me ? __("You") : row.member.employee_name, when }
		})
})
</script>
