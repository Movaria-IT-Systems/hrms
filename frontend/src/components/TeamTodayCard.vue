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
// Colleagues whose leave type the viewer may not see come as "absent".
const AWAY = {
	leave: __("Vacation"),
	sick: __("Sick"),
	absent: __("Absent"),
	home: __("Home office"),
}

// Absences change rarely; the Home view asks for a reload on every visit and tab switch.
const STALE_AFTER_MS = 5 * 60_000
let requestedAt = Date.now()

const team = createResource({
	url: "hr_addon.api.team_calendar.get_team_today",
	auto: true,
})

function reload({ force = false } = {}) {
	if (team.loading) return
	if (!force && Date.now() - requestedAt < STALE_AFTER_MS) return
	requestedAt = Date.now()
	team.reload()
}

defineExpose({ reload })

function initials(name) {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "?"
	return `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ""}`.toUpperCase()
}

const awayToday = computed(() =>
	(team.data?.away || [])
		.filter((row) => AWAY[row.kind])
		.map((row) => ({
			employee: row.employee,
			name: row.is_me ? __("You") : row.employee_name,
			initials: initials(row.employee_name),
			isMe: row.is_me,
			kind: row.kind,
			pending: row.pending,
			label: AWAY[row.kind],
		}))
		.sort((a, b) => Number(b.isMe) - Number(a.isMe) || a.name.localeCompare(b.name))
)

// Vacation and sickness that start after today and within two weeks, one line per request.
const upcoming = computed(() =>
	(team.data?.upcoming || []).map((row) => {
		const start = dayjs(row.from_date)
		const end = dayjs(row.to_date)
		const when = row.from_date === row.to_date
			? start.format("ddd D MMM")
			: `${start.format(start.isSame(end, "month") ? "D" : "D MMM")}–${end.format("D MMM")}`
		return { ...row, start: row.from_date, name: row.is_me ? __("You") : row.employee_name, when }
	})
)
</script>
