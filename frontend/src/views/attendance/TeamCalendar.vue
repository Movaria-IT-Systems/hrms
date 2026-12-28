<template>
	<BaseLayout :fill="!isPhone">
		<template #body>
			<div class="tc-page">
				<h1 class="sr-only">{{ __("Team calendar") }}</h1>
				<div class="tc-toolbar">
					<label class="tc-filter" :class="department && 'is-set'">
						<FeatherIcon name="filter" class="h-4 w-4" aria-hidden="true" />
						<select v-model="department" :aria-label="__('Department')">
							<option value="">{{ __("All departments") }}</option>
							<option v-for="row in team.data?.departments || []" :key="row.value" :value="row.value">
								{{ row.label }}
							</option>
						</select>
					</label>
					<div class="flex items-center gap-1">
						<button type="button" class="hr-btn hr-btn-today" @click="goToday">{{ __("Today") }}</button>
						<MonthPicker v-model="cursor" />
					</div>
					<div class="tc-toolbar-end">
						<button
							type="button"
							class="hr-btn tc-absent"
							:aria-pressed="absentOnly ? 'true' : 'false'"
							@click="absentOnly = !absentOnly"
						>
							{{ __("Absent today") }}
							<span class="tc-count">{{ absentToday.length }}</span>
						</button>
						<div ref="legendRoot" class="relative hidden md:block">
							<button
								type="button"
								class="hr-btn !px-2.5"
								:aria-expanded="legendOpen ? 'true' : 'false'"
								:aria-label="__('Colours and help')"
								:title="__('Colours and help')"
								@click="legendOpen = !legendOpen"
							>
								<FeatherIcon name="info" class="h-[17px] w-[17px]" />
							</button>
							<div v-if="legendOpen" class="tc-legend" role="dialog" :aria-label="__('Colours and help')">
								<div class="hr-legend !flex-col !gap-2.5">
									<span v-for="item in legend" :key="item.key">
										<span class="hr-swatch" :class="item.tile"></span>
										{{ item.label }}
									</span>
								</div>
								<p class="hr-muted m-0 text-[13px] leading-[19px]">
									{{
										__(
											"Plan in your own row: click the first and the last day, or drag. Then choose vacation, sick or home office."
										)
									}}
								</p>
							</div>
						</div>
						<button type="button" class="hr-btn hr-btn-primary tc-plan" :aria-label="__('Plan time off')" @click="planTimeOff">
							<FeatherIcon name="plus" class="h-[17px] w-[17px]" />
							<span class="hidden md:inline">{{ __("Plan time off") }}</span>
						</button>
					</div>
				</div>

				<div v-if="team.loading && !team.data" class="hr-muted py-10 text-center text-sm">
					{{ __("Loading") }}
				</div>
				<div v-else-if="team.error && !team.data" class="hr-muted py-10 text-center text-sm">
					{{ __("The calendar could not be loaded.") }}
					<button type="button" class="hr-btn" @click="load">{{ __("Try again") }}</button>
				</div>
				<div v-else-if="!visibleMembers.length" class="hr-muted py-10 text-center text-sm">
					{{ absentOnly ? __("Nobody is away today") : __("No employees found") }}
				</div>
				<div v-else-if="isPhone" class="flex flex-col px-3 pb-4">
					<div v-if="!agenda.length" class="hr-muted py-8 text-center text-sm">
						{{ __("Nobody is away this month") }}
					</div>
					<template v-for="day in agenda" :key="day.key">
					<h2 v-if="day.monthLabel" class="tc-agenda-month">{{ day.monthLabel }}</h2>
					<div class="tc-agenda-day" :class="day.isToday && 'is-today'">
						<div class="tc-agenda-date">
							<span class="tc-agenda-weekday">{{ day.weekday }}</span>
							<span class="tc-agenda-num">{{ day.day }}</span>
						</div>
						<div class="flex min-w-0 grow flex-col gap-1.5">
							<div v-if="!day.people.length" class="hr-muted text-sm leading-8">
								{{ __("Everyone is in") }}
							</div>
							<button
								v-for="person in day.people"
								:key="person.member.employee"
								type="button"
								class="tc-agenda-person"
								@click="person.member.is_me ? openMyDay(day.key) : select(person.member, person.cell)"
							>
								<span class="tc-avatar" :class="person.member.is_me && 'is-me'" aria-hidden="true">
									<img v-if="person.member.image" :src="person.member.image" alt="" />
									<template v-else>{{ initials(person.member.employee_name) }}</template>
								</span>
								<span class="min-w-0 grow truncate text-left text-[15px]">
									{{ person.member.is_me ? __("You") : person.member.employee_name }}
								</span>
								<span class="tt-kind" :class="[`k-${person.cell.kind}`, person.cell.pending && 'is-pending']">
									{{ KINDS[person.cell.kind].label }}
								</span>
							</button>
						</div>
					</div>
					</template>
				</div>
				<div v-else ref="scroller" class="tc-scroll" :class="team.loading && 'is-loading'">
					<table class="tc-table" :style="{ width: `max(100%, ${NAME_WIDTH + dates.length * DAY_WIDTH}px)` }">
						<thead>
							<tr class="tc-months">
								<th class="tc-name tc-name-col"></th>
								<th v-for="month in monthSpans" :key="month.key" :colspan="month.days" scope="colgroup">
									<span>{{ month.label }}</span>
								</th>
							</tr>
							<tr class="tc-days">
								<th class="tc-name tc-name-col" scope="col">
									{{ visibleMembers.length === 1 ? __("1 person") : __("{0} people", [visibleMembers.length]) }}
								</th>
								<th
									v-for="date in dates"
									:key="date.key"
									:data-today="date.isToday || undefined"
									:data-date="date.key"
									scope="col"
									:class="[date.isOff && 'is-off', date.isToday && 'is-today', date.edge]"
								>
									<span class="tc-weekday">{{ date.weekday }}</span>
									<span class="tc-daynum">{{ date.day }}</span>
								</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="member in visibleMembers" :key="member.employee" :class="member.is_me && 'is-mine'">
								<th class="tc-name tc-name-col" scope="row">
									<div class="flex items-center gap-2.5">
										<span class="tc-avatar tc-avatar-lg" :class="member.is_me && 'is-me'" aria-hidden="true">
											<img v-if="member.image" :src="member.image" alt="" />
											<template v-else>{{ initials(member.employee_name) }}</template>
										</span>
										<div class="min-w-0">
											<div class="truncate text-sm font-medium leading-[18px]" :title="member.employee_name">
												{{ member.employee_name }}
											</div>
											<div
												v-if="member.is_me && vacationLeft !== null"
												class="hr-muted flex items-center gap-1 text-xs leading-4"
												:title="__('Vacation days left this year')"
											>
												<FeatherIcon name="sun" class="h-3 w-3 text-[#ca8a04]" aria-hidden="true" />
												{{ __("{0} days left", [vacationLeft]) }}
											</div>
											<div v-else class="hr-muted truncate text-xs leading-4">
												{{ member.department_name || member.designation || "" }}
											</div>
										</div>
									</div>
								</th>
								<td
									v-for="(cell, index) in member.days"
									:key="cell.date"
									class="tc-cell"
									:class="[dates[index]?.isToday && 'is-today', dates[index]?.edge, joinClass(member, index)]"
								>
									<button
										type="button"
										class="tc-tile"
										:class="tileClass(member, barCell(member, index))"
										:tabindex="member.is_me ? 0 : -1"
										:title="`${member.employee_name} · ${dayjs(cell.date).format('ddd, D MMM')} · ${describe(cell)}`"
										:aria-label="`${dayjs(cell.date).format('ddd, D MMM')}: ${describe(cell)}`"
										@pointerdown="member.is_me ? startDrag(cell, $event) : null"
										@pointerenter="member.is_me ? dragRange(cell) : null"
										@click="member.is_me ? tapMyDay(cell) : select(member, cell)"
									>
										<FeatherIcon v-if="showsIcon(member, index)" :name="KINDS[cell.kind].icon" class="h-4 w-4" />
										<template v-else>{{ dates[index]?.day }}</template>
									</button>
								</td>
							</tr>
						</tbody>
					</table>
				</div>

				<div v-if="selected || range" class="tc-actions">
					<div v-if="selected" class="hr-actionbar">
						<span class="font-medium">
							{{ selected.member.employee_name }} · {{ dayjs(selected.cell.date).format("ddd, D MMM") }}
						</span>
						<span class="hr-actionbar-hint mr-2">{{ describe(selected.cell) }}</span>
						<button type="button" class="hr-actionbar-quiet" :aria-label="__('Close')" @click="selected = null">
							<FeatherIcon name="x" class="h-4 w-4" />
						</button>
					</div>
					<div v-else class="hr-actionbar max-w-full" role="region" :aria-label="__('Plan time off')">
						<span class="mr-1 font-medium">{{ rangeTitle }}</span>
						<span class="hr-actionbar-hint mr-2">{{ rangeHint }}</span>
						<template v-if="rangeRequest">
							<button type="button" @click="openExisting">
								{{ rangeRequest.pending ? __("Change or withdraw request") : __("View request") }}
							</button>
							<button v-if="tracksTime && rangeIsSingleDay && !isFutureRange" type="button" @click="openMyDay(range.start)">
								{{ __("Open day") }}
							</button>
						</template>
						<template v-else>
							<button v-for="option in planOptions" :key="option.kind" type="button" @click="plan(option.kind)">
								<FeatherIcon :name="option.icon" class="h-4 w-4" />
								{{ option.label }}
							</button>
							<button v-if="tracksTime && rangeIsSingleDay && !isFutureRange" type="button" @click="openMyDay(range.start)">
								{{ __("Fix check-ins") }}
							</button>
						</template>
						<button type="button" class="hr-actionbar-quiet" @click="clearRange">{{ __("Cancel") }}</button>
					</div>
				</div>
			</div>
		</template>
		<template #overlay>
			<RequestSheet
				:open="sheet.open"
				:fromDate="range?.start || sheet.date"
				:toDate="range?.end || sheet.date"
				:initialKind="sheet.kind"
				:request="sheet.request"
				@close="sheet.open = false"
				@saved="(request) => onRequestChanged(request, __('Request sent'))"
				@deleted="(request) => onRequestChanged(request, __('Request withdrawn'))"
			/>
		</template>
	</BaseLayout>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { onIonViewDidEnter, onIonViewWillEnter, onIonViewWillLeave } from "@ionic/vue"
import { createResource, FeatherIcon, toast } from "frappe-ui"

import BaseLayout from "@/components/BaseLayout.vue"
import RequestSheet from "@/components/RequestSheet.vue"
import MonthPicker from "@/components/MonthPicker.vue"
import { leaveBalance, vacationDaysLeft } from "@/data/leaves"
import { tracksTime } from "@/data/timeTracking"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const router = useRouter()

// The chosen month and the next one, so holidays over a month or year end stay in one view.
const MONTHS = 2
const NAME_WIDTH = 216
const DAY_WIDTH = 38
// Days kept visible before today.
const DAYS_BEFORE = 7

const cursor = ref(dayjs().startOf("month"))
const department = ref("")
const selected = ref(null)
const scroller = ref(null)
const range = ref(null)
const dragging = ref(false)
const sheet = reactive({ open: false, kind: "leave", request: null, date: "" })
const legendOpen = ref(false)
const legendRoot = ref(null)
const absentOnly = ref(false)

// Phones get a list of who is away per day: a month of columns does not fit.
const phoneQuery = window.matchMedia("(max-width: 767px)")
const isPhone = ref(phoneQuery.matches)
function onPhoneChange(event) {
	isPhone.value = event.matches
}

// Tile look per day kind. Days without a request show their date, faded.
const KINDS = {
	leave: { tile: "k-leave", icon: "sun", label: __("Vacation") },
	sick: { tile: "k-sick", icon: "thermometer", label: __("Sick") },
	absent: { tile: "k-absent", icon: "user-x", label: __("Absent") },
	home: { tile: "k-home", icon: "home", label: __("Home office") },
	holiday: { tile: "k-holiday", icon: "calendar", label: __("Public holiday") },
	missing: { tile: "is-missing", icon: null, label: __("Not recorded") },
	free: { tile: "is-free", icon: null, label: __("Free day") },
}

const planOptions = computed(() => [
	{ kind: "leave", label: __("Vacation"), icon: "sun" },
	{ kind: "sick", label: __("Sick"), icon: "thermometer" },
	{ kind: "home_office", label: __("Home office"), icon: "home" },
])

const legend = computed(() => [
	{ key: "leave", tile: "k-leave", label: __("Vacation") },
	{ key: "pending", tile: "k-leave is-pending", label: __("Waiting for approval") },
	{ key: "sick", tile: "k-sick", label: __("Sick") },
	{ key: "absent", tile: "k-absent", label: __("Absent") },
	{ key: "home", tile: "k-home", label: __("Home office") },
	{ key: "holiday", tile: "k-holiday", label: __("Public holiday") },
	{ key: "free", tile: "is-free", label: __("Weekend or free day") },
	...(tracksTime.value ? [{ key: "missing", tile: "is-missing", label: __("Not recorded") }] : []),
])

const team = createResource({ url: "hr_addon.api.team_calendar.get_team_calendar" })
// Only for another month or a rebuilt grid: a refresh stays where the user scrolled.
watch([() => team.data?.from_date, scroller], scrollToStart, { flush: "post" })

const members = computed(() => {
	const list = team.data?.members || []
	return [...list.filter((member) => member.is_me), ...list.filter((member) => !member.is_me)]
})

const myDays = computed(() => members.value.find((member) => member.is_me)?.days || [])

// Built from the loaded range, not from the chosen month: both differ while a month loads.
const dates = computed(() => {
	if (!team.data?.from_date) return []
	const start = dayjs(team.data.from_date)
	const count = dayjs(team.data.to_date).diff(start, "day") + 1
	return Array.from({ length: count }, (_, index) => {
		const date = start.add(index, "day")
		const isWeekend = [0, 6].includes(date.day())
		return {
			key: date.format("YYYY-MM-DD"),
			day: date.date(),
			weekday: date.format("dd"),
			isToday: date.isSame(dayjs(), "day"),
			isOff: isWeekend || myDays.value[index]?.kind === "holiday",
			edge: index && date.date() === 1 ? "is-month" : index && date.day() === 1 ? "is-week" : "",
		}
	})
})

const monthSpans = computed(() => {
	const spans = []
	for (const date of dates.value) {
		const key = date.key.slice(0, 7)
		if (spans.at(-1)?.key === key) spans.at(-1).days += 1
		else spans.push({ key, days: 1, label: dayjs(date.key).format("MMMM YYYY") })
	}
	return spans
})

const todayKey = computed(() => dayjs().format("YYYY-MM-DD"))

const absentToday = computed(() =>
	members.value.filter((member) => {
		const cell = member.days.find((day) => day.date === todayKey.value)
		return cell && ["leave", "sick", "absent"].includes(cell.kind)
	})
)

// "Absent today" keeps your own row, so you can still plan from it.
const visibleMembers = computed(() => {
	if (!absentOnly.value) return members.value
	return members.value.filter((member) => member.is_me || absentToday.value.includes(member))
})

// Only your own balance: colleagues' vacation days are not shown.
const vacationLeft = computed(() => vacationDaysLeft(leaveBalance.data))

const rangeIsSingleDay = computed(() => range.value && range.value.start === range.value.end)
const isFutureRange = computed(() => range.value && dayjs(range.value.start).isAfter(dayjs(), "day"))

const rangeCells = computed(() => {
	if (!range.value) return []
	return myDays.value.filter((cell) => cell.date >= range.value.start && cell.date <= range.value.end)
})

// A single tapped day that already has a request opens that request.
const rangeRequest = computed(() => {
	if (!rangeIsSingleDay.value) return null
	const cell = rangeCells.value[0]
	return cell?.request ? { ...cell.request, pending: cell.pending } : null
})

const rangeTitle = computed(() => {
	if (!range.value) return ""
	const start = dayjs(range.value.start)
	const end = dayjs(range.value.end)
	if (rangeIsSingleDay.value) return start.format("dddd, D MMM")
	const sameMonth = start.isSame(end, "month")
	return `${start.format(sameMonth ? "D" : "D MMM")} – ${end.format("D MMM")}`
})

const rangeHint = computed(() => {
	if (!range.value) return ""
	if (rangeRequest.value) return describe(rangeCells.value[0])
	const total = rangeCells.value.length
	const working = rangeCells.value.filter((cell) => !["free", "holiday"].includes(cell.kind)).length
	const days = total === 1 ? __("1 day") : __("{0} days", [total])
	if (total === 1) return rangeIsSingleDay.value ? describe(rangeCells.value[0]) : days
	return __("{0} · {1} working days · tap a day to start over", [days, working])
})

function load() {
	selected.value = null
	team.submit({
		year: cursor.value.year(),
		month: cursor.value.month() + 1,
		months: MONTHS,
		department: department.value || null,
	})
}

function scrollToStart() {
	const container = scroller.value
	if (!container) return
	if (!container.clientWidth) {
		// While the page is still entering, the grid has no size and cannot scroll.
		const observer = new ResizeObserver(() => {
			if (!container.clientWidth) return
			observer.disconnect()
			scrollToStart()
		})
		observer.observe(container)
		return
	}
	const column = container.querySelector("[data-today]")
	if (!column || !cursor.value.isSame(dayjs(), "month")) {
		container.scrollLeft = 0
		return
	}
	container.scrollLeft = Math.max(0, column.offsetLeft - NAME_WIDTH - DAYS_BEFORE * column.offsetWidth)
}

function tileClass(member, cell) {
	return [
		KINDS[cell.kind]?.tile,
		cell.pending && "is-pending",
		cell.half_day && "is-half",
		member.is_me && "is-mine",
		member.is_me && inRange(cell.date) && "is-picked",
		!member.is_me && isSelected(member, cell) && "is-selected",
	]
}

// A half day keeps its number, because only half the tile is coloured.
function showsIcon(member, index) {
	const cell = member.days[index]
	return Boolean(KINDS[cell.kind]?.icon) && !cell.half_day && !(member.is_me && inRange(cell.date))
}

// Absences on neighbouring days join into one bar, as in a wall planner.
const BAR_KINDS = ["leave", "sick", "absent", "home", "holiday"]
function sameBar(a, b) {
	return Boolean(a && b) && !a.half_day && !b.half_day && BAR_KINDS.includes(a.kind) && a.kind === b.kind && Boolean(a.pending) === Boolean(b.pending)
}

// A free day (weekend) between two days of the same absence belongs to that bar.
function barCell(member, index) {
	const days = member.days
	const cell = days[index]
	if (cell?.kind !== "free") return cell
	let before = index - 1
	while (before >= 0 && days[before].kind === "free") before--
	let after = index + 1
	while (after < days.length && days[after].kind === "free") after++
	if (!sameBar(days[before], days[after])) return cell
	return { ...cell, kind: days[before].kind, pending: days[before].pending, bridge: true }
}

function joinClass(member, index) {
	if (member.is_me && inRange(member.days[index]?.date)) return ""
	const cell = barCell(member, index)
	return [
		sameBar(cell, barCell(member, index - 1)) && "join-l",
		sameBar(cell, barCell(member, index + 1)) && "join-r",
		cell?.bridge && "is-bridge",
	]
}

// Phone view: from today on for this month, only the chosen month otherwise. Days with nobody away are left out.
const agenda = computed(() => {
	const fromToday = cursor.value.isSame(dayjs(), "month")
	return dates.value
		.map((date, index) => ({
			...date,
			weekday: dayjs(date.key).format("ddd"),
			inMonth: dayjs(date.key).isSame(cursor.value, "month"),
			people: visibleMembers.value
				.map((member) => ({ member, cell: member.days[index] }))
				.filter(({ cell }) => cell && ["leave", "sick", "absent", "home"].includes(cell.kind)),
		}))
		.filter((day) => (fromToday || day.inMonth) && (!fromToday || day.key >= todayKey.value) && (day.people.length || day.isToday))
		.map((day, index, days) => ({
			...day,
			// The month picker names only the chosen month, the list runs on into the next one.
			monthLabel:
				index && days[index - 1].key.slice(0, 7) !== day.key.slice(0, 7) ? dayjs(day.key).format("MMMM YYYY") : "",
		}))
})

function initials(name) {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "?"
	const first = parts[0][0]
	const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
	return `${first}${last}`.toUpperCase()
}

function goToday() {
	const thisMonth = dayjs().startOf("month")
	if (cursor.value.isSame(thisMonth, "month")) nextTick(scrollToStart)
	else cursor.value = thisMonth
}

function planTimeOff() {
	const today = dayjs()
	clearRange()
	sheet.date = (cursor.value.isAfter(today, "month") ? cursor.value : today).format("YYYY-MM-DD")
	plan("leave")
}

function describe(cell) {
	if (!cell) return ""
	const hours = cell.hours ? ` · ${Number(cell.hours).toFixed(2)} h` : ""
	const pending = cell.pending ? ` (${__("waiting for approval")})` : ""
	const half = cell.half_day ? ` · ${__("half day")}` : ""
	switch (cell.kind) {
		case "work":
			return `${__("At work")}${hours}`
		case "home":
			return `${__("Home office")}${half}${pending}${hours}`
		case "leave":
			return `${__("Vacation")} · ${cell.leave_type || ""}${half}${pending}`
		case "sick":
			return `${__("Sick")} · ${cell.leave_type}${half}${pending}`
		case "absent":
			return `${__("Absent")}${half}${pending}`
		case "holiday":
			return __("Holiday")
		case "missing":
			return __("No check-in or leave recorded")
		case "open":
			return __("Working day")
		default:
			return hours ? `${__("Free day")}${hours}` : __("Free day")
	}
}

function select(member, cell) {
	selected.value = { member, cell }
}

function isSelected(member, cell) {
	return selected.value?.member.employee === member.employee && selected.value?.cell.date === cell.date
}

function inRange(date) {
	return Boolean(range.value) && date >= range.value.start && date <= range.value.end
}

let dragAnchor = null
let dragMoved = false

function setRange(a, b) {
	range.value = a <= b ? { start: a, end: b } : { start: b, end: a }
}

// Tap one day, then tap the last day of the period. Tapping the only selected day clears it.
function tapMyDay(cell) {
	selected.value = null
	if (dragMoved) {
		dragMoved = false
		return
	}
	const current = range.value
	if (current && current.start === current.end) {
		if (cell.date === current.start) clearRange()
		else setRange(current.start, cell.date)
		return
	}
	setRange(cell.date, cell.date)
}

// Mouse only: on touch screens a drag has to scroll the table.
function startDrag(cell, event) {
	if (event.pointerType !== "mouse") return
	dragAnchor = cell.date
	dragMoved = false
	dragging.value = true
}

function dragRange(cell) {
	if (!dragging.value || cell.date === dragAnchor) return
	dragMoved = true
	selected.value = null
	setRange(dragAnchor, cell.date)
}

function stopDrag() {
	dragging.value = false
	// The click after a drag lands on the table, not on a day, so drop the flag afterwards.
	setTimeout(() => (dragMoved = false), 0)
}

function clearRange() {
	range.value = null
	dragging.value = false
}

function plan(kind) {
	sheet.request = null
	sheet.kind = kind
	sheet.open = true
}

function openExisting() {
	sheet.request = { kind: rangeRequest.value.kind, name: rangeRequest.value.name }
	sheet.open = true
}

function onRequestChanged(request, message) {
	sheet.open = false
	clearRange()
	leaveBalance.reload()
	toast({
		title: message,
		text: request?.parts > 1 ? __("Sent as {0} requests, one for each year's vacation.", [request.parts]) : "",
		icon: "check-circle",
		position: "bottom-center",
		iconClasses: "text-green-500",
	})
	load()
}

function openMyDay(date) {
	if (!tracksTime.value) {
		const cell = myDays.value.find((day) => day.date === date)
		if (cell?.request) {
			sheet.request = cell.request
			sheet.open = true
		}
		return
	}
	router.push({ name: "WorkdayDayView", params: { date } })
}

function closeLegend(event) {
	if (!legendRoot.value?.contains(event.target)) legendOpen.value = false
}

onMounted(() => {
	phoneQuery.addEventListener("change", onPhoneChange)
	window.addEventListener("pointerup", stopDrag)
	document.addEventListener("pointerdown", closeLegend)
})
onBeforeUnmount(() => {
	phoneQuery.removeEventListener("change", onPhoneChange)
	window.removeEventListener("pointerup", stopDrag)
	document.removeEventListener("pointerdown", closeLegend)
})

watch([cursor, department], () => {
	clearRange()
	load()
}, { immediate: true })

onIonViewWillEnter(() => {
	if (team.data) load()
})
// A page that is left is hidden, which loses its scroll position.
let leftAt = null
onIonViewWillLeave(() => {
	leftAt = scroller.value && { left: scroller.value.scrollLeft, top: scroller.value.scrollTop }
})
onIonViewDidEnter(() => {
	if (leftAt) scroller.value?.scrollTo(leftAt)
})
</script>
