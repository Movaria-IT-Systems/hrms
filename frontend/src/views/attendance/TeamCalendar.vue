<template>
	<ion-page>
		<ion-content class="app-shell-content">
			<div class="hr-page flex min-h-full w-full flex-col">
				<div class="hr-wash" aria-hidden="true"><span></span><span></span><span></span></div>
				<div class="hr-wrap mx-auto flex w-full max-w-[87.5rem] flex-1 flex-col gap-5 px-4 py-6 lg:px-8">
					<div class="flex flex-col gap-1">
						<nav class="hr-crumb" :aria-label="__('Breadcrumb')">
							<router-link :to="{ name: 'Home' }">{{ __("Home") }}</router-link>
							<span aria-hidden="true">/</span>
							<span aria-current="page">{{ __("Team calendar") }}</span>
						</nav>
						<h1 class="hr-h1">{{ __("Team calendar") }}</h1>
					</div>

					<section class="hr-panel flex flex-col gap-5 px-4 pb-5 pt-4 sm:px-5">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-1">
								<MonthPicker v-model="cursor" />
								<button type="button" class="hr-btn hr-btn-today ml-2" :disabled="!todayDoesSomething" @click="goToday">{{ __("Today") }}</button>
							</div>
							<div class="flex flex-wrap items-center gap-1">
								<button
									type="button"
									class="hr-btn"
									:aria-expanded="filterOpen ? 'true' : 'false'"
									@click="filterOpen = !filterOpen"
								>
									<FeatherIcon name="sliders" class="h-[17px] w-[17px]" />
									{{ department || __("All departments") }}
								</button>
								<button
									type="button"
									class="hr-btn"
									:aria-pressed="absentOnly ? 'true' : 'false'"
									@click="absentOnly = !absentOnly"
								>
									{{ __("Absent today") }}
									<span class="font-semibold text-[#1b7aad]">{{ absentToday.length }}</span>
								</button>
								<button type="button" class="hr-btn hr-btn-primary ml-2" @click="planTimeOff">
									<FeatherIcon name="plus" class="h-[17px] w-[17px]" />
									{{ __("Plan time off") }}
								</button>
							</div>
						</div>

						<div v-if="filterOpen" class="-mt-2 flex flex-wrap items-center gap-3">
							<label class="hr-label" for="tc-department">{{ __("Department") }}</label>
							<select id="tc-department" v-model="department" class="tc-select">
								<option value="">{{ __("All departments") }}</option>
								<option v-for="name in team.data?.departments || []" :key="name" :value="name">
									{{ name }}
								</option>
							</select>
							<span class="hr-muted text-[13px]">{{ todaySummary }}</span>
						</div>

						<p class="hr-note">
							<FeatherIcon name="info" class="h-4 w-4 shrink-0" aria-hidden="true" />
							<span>
								{{
									__(
										"Plan your own time in your row: tap a day, then tap the last day of the period (or drag with the mouse). Then choose vacation, sick or home office."
									)
								}}
							</span>
						</p>

						<div v-if="team.loading && !team.data" class="hr-muted py-10 text-center text-sm">
							{{ __("Loading") }}
						</div>
						<div v-else-if="!visibleMembers.length" class="hr-muted py-10 text-center text-sm">
							{{ absentOnly ? __("Nobody is away today") : __("No employees found") }}
						</div>
						<div v-else ref="scroller" class="select-none overflow-x-auto">
							<table class="w-full border-separate border-spacing-0 text-sm">
								<thead>
									<tr>
										<th
											class="tc-name min-w-40 max-w-52 border-b border-[#e6e6e6] pb-2.5 pr-3 text-left align-bottom text-[13px] font-normal text-[#666] sm:min-w-[200px] sm:max-w-[13rem] dark:border-[#333]"
										>
											{{ visibleMembers.length === 1 ? __("1 person") : __("{0} people", [visibleMembers.length]) }}
										</th>
										<th
											v-for="date in dates"
											:key="date.key"
											:data-today="date.isToday || undefined"
											class="border-b border-[#e6e6e6] px-0 pb-2 text-center font-normal dark:border-[#333]"
										>
											<span class="flex flex-col items-center gap-1">
												<span
													class="text-[11px] leading-[14px]"
													:class="date.isToday ? 'text-[#1b7aad]' : date.isOff ? 'text-[#9a9a9a]' : 'hr-muted'"
												>
													{{ date.weekday }}
												</span>
												<span class="tc-head-num" :class="[date.isToday && 'is-today', date.isOff && !date.isToday && 'text-[#9a9a9a]']">
													{{ date.day }}
												</span>
											</span>
										</th>
									</tr>
								</thead>
								<tbody>
									<tr v-for="member in visibleMembers" :key="member.employee" class="tc-row">
										<td class="tc-name min-w-40 max-w-52 py-2 pr-3 sm:min-w-[200px] sm:max-w-[13rem]">
											<div class="flex items-center gap-2.5">
												<span class="tc-avatar" :class="member.is_me && 'is-me'" aria-hidden="true">
													{{ initials(member.employee_name) }}
												</span>
												<div class="min-w-0">
													<div class="truncate text-sm font-medium leading-[19px]" :title="member.employee_name">
														{{ member.employee_name }}
													</div>
													<div class="hr-muted flex items-center gap-2.5 text-xs leading-4">
														<span class="truncate">
															{{ member.is_me ? __("You") : member.department || member.designation || "" }}
														</span>
														<span
															v-if="member.is_me && vacationLeft !== null"
															class="inline-flex shrink-0 items-center gap-1"
															:title="__('Vacation days left this year')"
														>
															<FeatherIcon name="sun" class="h-3.5 w-3.5 text-[#ca8a04]" aria-hidden="true" />
															{{ __("{0} days left", [vacationLeft]) }}
														</span>
													</div>
												</div>
											</div>
										</td>
										<td v-for="(cell, index) in member.days" :key="cell.date" class="p-0 text-center">
											<button
												type="button"
												class="tc-tile"
												:class="tileClass(member, cell, dates[index])"
												:title="`${member.employee_name} · ${dayjs(cell.date).format('ddd, D MMM')} · ${describe(cell)}`"
												:aria-label="`${dayjs(cell.date).format('ddd, D MMM')}: ${describe(cell)}`"
												@pointerdown="member.is_me ? startDrag(cell, $event) : null"
												@pointerenter="member.is_me ? dragRange(cell) : null"
												@click="member.is_me ? tapMyDay(cell) : select(member, cell)"
											>
												<FeatherIcon
													v-if="KINDS[cell.kind]?.icon && !(member.is_me && inRange(cell.date))"
													:name="KINDS[cell.kind].icon"
													class="h-[15px] w-[15px]"
												/>
												<template v-else>{{ dates[index]?.day }}</template>
											</button>
										</td>
									</tr>
								</tbody>
							</table>
						</div>

						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="hr-legend">
								<span v-for="item in legend" :key="item.key">
									<span class="hr-swatch" :class="item.tile"></span>
									{{ item.label }}
								</span>
							</div>
						</div>
					</section>

					<div v-if="selected" class="sticky bottom-4 z-30 mt-auto flex justify-center">
						<div class="hr-actionbar">
							<span class="font-medium">
								{{ selected.member.employee_name }} · {{ dayjs(selected.cell.date).format("ddd, D MMM") }}
							</span>
							<span class="hr-actionbar-hint mr-2">{{ describe(selected.cell) }}</span>
							<button type="button" class="hr-actionbar-quiet" :aria-label="__('Close')" @click="selected = null">
								<FeatherIcon name="x" class="h-4 w-4" />
							</button>
						</div>
					</div>

					<div v-if="range" class="sticky bottom-4 z-30 mt-auto flex justify-center">
						<div class="hr-actionbar max-w-full" role="region" :aria-label="__('Plan time off')">
							<span class="mr-1 font-medium">{{ rangeTitle }}</span>
							<span class="hr-actionbar-hint mr-2">{{ rangeHint }}</span>
							<template v-if="rangeRequest">
								<button type="button" @click="openExisting">
									{{ rangeRequest.pending ? __("Change or withdraw request") : __("View request") }}
								</button>
								<button v-if="rangeIsSingleDay && !isFutureRange" type="button" @click="openMyDay(range.start)">
									{{ __("Open day") }}
								</button>
							</template>
							<template v-else>
								<button v-for="option in planOptions" :key="option.kind" type="button" @click="plan(option.kind)">
									<FeatherIcon :name="option.icon" class="h-4 w-4" />
									{{ option.label }}
								</button>
								<button v-if="rangeIsSingleDay && !isFutureRange" type="button" @click="openMyDay(range.start)">
									{{ __("Fix check-ins") }}
								</button>
							</template>
							<button type="button" class="hr-actionbar-quiet" @click="clearRange">{{ __("Cancel") }}</button>
						</div>
					</div>
				</div>
			</div>
		</ion-content>

		<ion-footer class="ion-no-border">
			<AppTabBar active="leaves" />
		</ion-footer>

		<RequestSheet
			:open="sheet.open"
			:fromDate="range?.start"
			:toDate="range?.end"
			:initialKind="sheet.kind"
			:request="sheet.request"
			@close="sheet.open = false"
			@saved="(request) => onRequestChanged(request, __('Request sent'))"
			@deleted="(request) => onRequestChanged(request, __('Request withdrawn'))"
		/>
	</ion-page>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue"
import { useRouter } from "vue-router"
import { IonPage, IonContent, IonFooter, onIonViewWillEnter } from "@ionic/vue"
import { createResource, FeatherIcon, toast } from "frappe-ui"

import RequestSheet from "@/components/RequestSheet.vue"
import AppTabBar from "@/components/AppTabBar.vue"
import MonthPicker from "@/components/MonthPicker.vue"
import { leaveBalance, vacationDaysLeft } from "@/data/leaves"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const router = useRouter()

const cursor = ref(dayjs().startOf("month"))
const department = ref("")
const selected = ref(null)
const scroller = ref(null)
const range = ref(null)
const dragging = ref(false)
const sheet = reactive({ open: false, kind: "leave", request: null })
const filterOpen = ref(false)
const absentOnly = ref(false)

// Tile look per day kind. Days without a request show their date, faded.
const KINDS = {
	leave: { tile: "k-leave", icon: "sun", label: __("Vacation") },
	sick: { tile: "k-sick", icon: "thermometer", label: __("Sick") },
	home: { tile: "k-home", icon: "home", label: __("Home office") },
	holiday: { tile: "k-holiday", icon: "calendar", label: __("Public holiday") },
	missing: { tile: "is-missing", icon: null, label: __("Not recorded") },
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
	{ key: "home", tile: "k-home", label: __("Home office") },
	{ key: "holiday", tile: "k-holiday", label: __("Public holiday") },
	{ key: "missing", tile: "is-missing", label: __("Not recorded") },
	{ key: "weekend", tile: "is-weekend", label: __("Weekend") },
])

const monthLabel = computed(() => cursor.value.format("MMMM YYYY"))

const team = createResource({
	url: "hr_addon.api.team_calendar.get_team_calendar",
	onSuccess() {
		nextTick(() => {
			scrollToToday()
			measureTable()
		})
	},
})

const members = computed(() => {
	const list = team.data?.members || []
	return [...list.filter((member) => member.is_me), ...list.filter((member) => !member.is_me)]
})

const myDays = computed(() => members.value.find((member) => member.is_me)?.days || [])

const dates = computed(() => {
	const start = cursor.value.startOf("month")
	return Array.from({ length: start.daysInMonth() }, (_, index) => {
		const date = start.date(index + 1)
		return {
			key: date.format("YYYY-MM-DD"),
			day: date.date(),
			weekday: date.format("dd"),
			isWeekend: [0, 6].includes(date.day()),
			isToday: date.isSame(dayjs(), "day"),
		}
	}).map((date, index) => ({
		...date,
		isOff: date.isWeekend || myDays.value[index]?.kind === "holiday",
	}))
})

const todayKey = computed(() => dayjs().format("YYYY-MM-DD"))

const absentToday = computed(() =>
	members.value.filter((member) => {
		const cell = member.days.find((day) => day.date === todayKey.value)
		return cell && ["leave", "sick"].includes(cell.kind)
	})
)

// "Absent today" keeps your own row, so you can still plan from it.
const visibleMembers = computed(() => {
	if (!absentOnly.value) return members.value
	return members.value.filter((member) => member.is_me || absentToday.value.includes(member))
})

// Only your own balance: colleagues' vacation days are not shown.
const vacationLeft = computed(() => vacationDaysLeft(leaveBalance.data))

const todaySummary = computed(() => {
	const today = dayjs().format("YYYY-MM-DD")
	const counts = {}
	for (const member of members.value) {
		const cell = member.days.find((day) => day.date === today)
		if (cell) counts[cell.kind] = (counts[cell.kind] || 0) + 1
	}
	if (!Object.keys(counts).length) return ""
	const away = (counts.leave || 0) + (counts.sick || 0)
	return __("Today: {0} at work, {1} home office, {2} away", [
		(counts.work || 0) + (counts.open || 0),
		counts.home || 0,
		away,
	])
})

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
		department: department.value || null,
	})
}

function scrollToToday() {
	const container = scroller.value
	const column = container?.querySelector("[data-today]")
	if (!container || !column) return
	container.scrollLeft = Math.max(0, column.offsetLeft - container.clientWidth / 2)
}

// "Today" does something when another month is shown, or when the table is wider
// than the screen and can scroll back to today. Otherwise it is disabled.
const tableScrolls = ref(false)
function measureTable() {
	const container = scroller.value
	tableScrolls.value = !!container && container.scrollWidth > container.clientWidth + 1
}
const todayDoesSomething = computed(() => !cursor.value.isSame(dayjs(), "month") || tableScrolls.value)

function tileClass(member, cell, date) {
	const kind = KINDS[cell.kind]
	return [
		kind?.tile,
		cell.pending && "is-pending",
		date?.isWeekend && !kind?.icon && "is-weekend",
		date?.isWeekend && kind?.icon && cell.kind !== "holiday" && "is-off-day",
		member.is_me && "is-mine",
		member.is_me && inRange(cell.date) && "is-picked",
		!member.is_me && isSelected(member, cell) && "is-selected",
	]
}

function initials(name) {
	const parts = (name || "").trim().split(/\s+/).filter(Boolean)
	if (!parts.length) return "?"
	const first = parts[0][0]
	const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
	return `${first}${last}`.toUpperCase()
}

function goToday() {
	const thisMonth = dayjs().startOf("month")
	if (cursor.value.isSame(thisMonth, "month")) nextTick(scrollToToday)
	else cursor.value = thisMonth
}

function planTimeOff() {
	router.push({ name: "LeaveApplicationFormView" })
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
		case "holiday":
			return __("Holiday")
		case "missing":
			return __("No check-in or leave recorded")
		case "open":
			return __("Planned workday")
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
	toast({
		title: message,
		icon: "check-circle",
		position: "bottom-center",
		iconClasses: "text-green-500",
	})
	load()
}

function openMyDay(date) {
	router.push({ name: "WorkdayDayView", params: { date } })
}

onMounted(() => {
	window.addEventListener("pointerup", stopDrag)
	window.addEventListener("resize", measureTable)
})
onBeforeUnmount(() => {
	window.removeEventListener("pointerup", stopDrag)
	window.removeEventListener("resize", measureTable)
})

watch([cursor, department], () => {
	clearRange()
	load()
}, { immediate: true })

onIonViewWillEnter(() => {
	if (team.data) load()
})
</script>
