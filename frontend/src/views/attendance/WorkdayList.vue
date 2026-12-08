<template>
	<ion-page>
		<ion-content class="app-shell-content">
			<div class="hr-page flex min-h-full w-full flex-col">
				<div class="hr-wash" aria-hidden="true"><span></span><span></span><span></span></div>
				<div
					class="hr-wrap mx-auto grid w-full max-w-[87.5rem] flex-1 grid-cols-1 content-start gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:px-8"
				>
					<div class="flex min-w-0 flex-col gap-5">
						<div class="flex flex-col gap-1">
							<nav class="hr-crumb" :aria-label="__('Breadcrumb')">
								<router-link :to="{ name: 'Home' }">{{ __("Home") }}</router-link>
								<span aria-hidden="true">/</span>
								<span aria-current="page">{{ __("Workdays") }}</span>
							</nav>
							<h1 class="hr-h1">{{ __("Workdays") }}</h1>
						</div>

						<section class="hr-panel flex flex-col gap-5 px-4 pb-5 pt-4 sm:px-5">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div class="flex items-center gap-1">
									<span class="hr-month min-w-[150px] sm:min-w-[168px]">{{ monthLabel }}</span>
									<button type="button" class="hr-icon-btn" :aria-label="__('Previous month')" @click="shiftMonth(-1)">
										<FeatherIcon name="chevron-left" class="h-[18px] w-[18px]" />
									</button>
									<button
										type="button"
										class="hr-icon-btn disabled:opacity-40"
										:aria-label="__('Next month')"
										:disabled="isLastMonth"
										@click="shiftMonth(1)"
									>
										<FeatherIcon name="chevron-right" class="h-[18px] w-[18px]" />
									</button>
									<button type="button" class="hr-btn ml-1" @click="cursor = dayjs().startOf('month')">
										{{ __("Today") }}
									</button>
								</div>
								<button type="button" class="hr-btn hr-btn-primary" @click="planRequest">
									{{ __("Plan time off") }}
								</button>
							</div>

							<div v-if="workdays.loading && !workdays.data" class="hr-muted py-10 text-center text-sm">
								{{ __("Loading") }}
							</div>
							<template v-else>
								<div class="flex select-none flex-col gap-1.5 sm:hidden">
									<button
										v-for="day in dayCells"
										:key="day.date"
										type="button"
										class="wd-list-day"
										:class="[day.classes, inRange(day.date) && 'is-picked']"
										@click="tapDay(day)"
										@dblclick.stop="openDay(day)"
									>
										<span class="flex min-w-0 items-center gap-3">
											<span class="wd-num" :class="day.isToday && 'is-today'">{{ day.number }}</span>
											<span class="min-w-0">
												<span class="block text-sm">{{ day.weekdayLong }}</span>
												<span v-if="day.label" class="wd-label hr-muted block" :class="day.pending && 'is-pending'">
													{{ day.label }}
												</span>
											</span>
										</span>
										<span class="flex shrink-0 items-center gap-2">
											<span v-if="day.hoursText" class="wd-hours">{{ day.hoursText }}</span>
											<span v-if="day.tile" class="wd-tile" :class="day.tile">
												<FeatherIcon :name="day.icon" class="h-3.5 w-3.5" />
											</span>
										</span>
									</button>
								</div>

								<div class="hidden select-none sm:block">
									<div class="grid grid-cols-7 pb-2">
										<span
											v-for="(label, index) in weekdayLabels"
											:key="label"
											class="pl-2.5 text-[13px] leading-[18px]"
											:class="index > 4 ? 'text-[#9a9a9a]' : 'hr-muted'"
										>
											{{ label }}
										</span>
									</div>
									<div class="wd-grid">
										<template v-for="(day, index) in cells" :key="day?.date || `blank-${index}`">
											<span v-if="!day" class="wd-blank"></span>
											<button
												v-else
												type="button"
												class="wd-day"
												:class="[day.classes, inRange(day.date) && 'is-picked']"
												:title="day.title"
												@pointerdown="startDrag(day, $event)"
												@pointerenter="dragRange(day)"
												@click="tapDay(day)"
												@dblclick.stop="openDay(day)"
											>
												<span class="flex w-full items-center justify-between">
													<span class="wd-num" :class="day.isToday && 'is-today'">{{ day.number }}</span>
													<span v-if="day.tile" class="wd-tile" :class="day.tile">
														<FeatherIcon :name="day.icon" class="h-3.5 w-3.5" />
													</span>
												</span>
												<span v-if="day.hoursText && !day.label" class="wd-hours">{{ day.hoursText }}</span>
												<span v-if="day.label" class="wd-label" :class="day.pending && 'is-pending'">{{ day.label }}</span>
												<span v-if="day.meter" class="wd-meter" :class="day.kind === 'missing' && 'is-warn'">
													<span :style="{ width: day.meter }"></span>
												</span>
											</button>
										</template>
									</div>
								</div>
							</template>

							<div class="flex flex-wrap items-center justify-between gap-3">
								<div class="hr-legend">
									<span v-for="item in legend" :key="item.label">
										<span class="hr-swatch" :class="item.tile"></span>
										{{ item.label }}
									</span>
								</div>
								<span class="hr-muted text-[13px]">
									{{ __("Click a first and a last day to plan time off. Double-click a day to fix check-ins.") }}
								</span>
							</div>
						</section>
					</div>

					<aside class="hr-card flex flex-col gap-7 self-start p-6 lg:mt-[82px]">
						<div class="flex flex-col gap-4">
							<h2 class="hr-h2">{{ totals.title }}</h2>
							<div>
								<div class="hr-label">{{ __("Worked") }}</div>
								<div class="flex items-baseline gap-2">
									<span class="hr-fig">{{ formatHours(totals.worked) }}</span>
									<span class="hr-muted text-sm">{{ __("of {0}", [formatHours(totals.target)]) }}</span>
								</div>
								<div class="hr-bar mt-2" role="progressbar" :aria-valuenow="totals.percent" aria-valuemin="0" aria-valuemax="100">
									<span :style="{ width: `${totals.percent}%` }"></span>
								</div>
							</div>
							<div class="grid grid-cols-2 gap-4">
								<div>
									<div class="hr-label">{{ __("This month") }}</div>
									<div class="hr-fig !text-xl" :class="totals.balance < 0 && 'hr-warn'">{{ formatBalance(totals.balance) }}</div>
								</div>
								<div v-if="summary.data?.overtime_enabled">
									<div class="hr-label">{{ __("Overtime balance") }}</div>
									<div class="hr-fig !text-xl" :class="summary.data.overtime_balance < 0 && 'hr-warn'">
										{{ formatBalance(summary.data.overtime_balance) }}
									</div>
								</div>
							</div>
							<div v-if="vacationLeft !== null" class="hr-muted flex items-center gap-1.5 text-sm">
								<FeatherIcon name="sun" class="h-3.5 w-3.5 text-[#ca8a04]" aria-hidden="true" />
								{{ __("{0} vacation days left this year", [vacationLeft]) }}
							</div>
						</div>

						<div v-if="attentionDays.length" class="flex flex-col">
							<h2 class="hr-h2 mb-1">
								{{ __("To resolve") }} <span class="hr-warn">{{ attentionDays.length }}</span>
							</h2>
							<p class="hr-muted m-0 mb-3 text-sm">{{ __("Working days with no check-in or leave.") }}</p>
							<button v-for="day in attentionDays" :key="day.date" type="button" class="wd-fix" @click="openDay(day)">
								<span class="flex grow flex-col">
									<span class="text-[15px] font-medium leading-5">{{ dayjs(day.date).format("ddd D MMM") }}</span>
									<span class="hr-warn text-[13px] leading-[18px]">{{ __(dayLook(day).label) }}</span>
								</span>
								<span class="text-sm font-medium text-[#1b7aad]">{{ __("Fix") }}</span>
							</button>
						</div>
					</aside>
				</div>

				<div v-if="range" class="sticky bottom-4 z-30 mt-auto flex justify-center px-4 pb-4">
					<div class="hr-actionbar max-w-full" role="region" :aria-label="__('Plan time off')">
						<span class="mr-1 font-medium">{{ rangeTitle }}</span>
						<span class="hr-actionbar-hint mr-2">{{ rangeHint }}</span>
						<button v-for="option in planOptions" :key="option.kind" type="button" @click="plan(option.kind)">
							<FeatherIcon :name="option.icon" class="h-4 w-4" />
							{{ option.label }}
						</button>
						<button v-if="rangeIsSingleDay" type="button" @click="openDay({ date: range.start })">
							{{ __("Fix check-ins") }}
						</button>
						<button type="button" class="hr-actionbar-quiet" @click="clearRange">{{ __("Cancel") }}</button>
					</div>
				</div>
			</div>
		</ion-content>

		<ion-footer class="ion-no-border">
			<AppTabBar active="attendance" />
		</ion-footer>

		<RequestSheet
			:open="sheetOpen"
			:fromDate="range?.start || sheetDate"
			:toDate="range?.end || sheetDate"
			:initialKind="sheetKind"
			@close="sheetOpen = false"
			@saved="onRequestSaved"
		/>
	</ion-page>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { IonPage, IonContent, IonFooter, onIonViewWillEnter } from "@ionic/vue"
import { createResource, FeatherIcon, toast } from "frappe-ui"

import RequestSheet from "@/components/RequestSheet.vue"
import AppTabBar from "@/components/AppTabBar.vue"
import { dayLook } from "@/utils/dayKinds"
import { formatBalance, formatHours } from "@/utils/hours"
import { leaveBalance, vacationDaysLeft } from "@/data/leaves"

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const router = useRouter()
const route = useRoute()

const MONTHS_AHEAD = 12

const cursor = ref(initialMonth())
const sheetOpen = ref(false)
const sheetDate = ref("")
const sheetKind = ref("leave")
const range = ref(null)
const dragging = ref(false)

const planOptions = computed(() => [
	{ kind: "leave", label: __("Vacation"), icon: "sun" },
	{ kind: "sick", label: __("Sick"), icon: "thermometer" },
	{ kind: "home_office", label: __("Home office"), icon: "home" },
])

const monthLabel = computed(() => cursor.value.format("MMMM YYYY"))
const isLastMonth = computed(() =>
	cursor.value.isSame(dayjs().add(MONTHS_AHEAD, "month"), "month")
)
const weekdayLabels = [1, 2, 3, 4, 5, 6, 0].map((day) => dayjs().day(day).format("ddd"))

const legend = computed(() => [
	{ label: __("Hours worked"), tile: "is-hours" },
	{ label: __("Needs fixing"), tile: "is-missing" },
	{ label: __("Vacation"), tile: "k-leave" },
	{ label: __("Waiting for approval"), tile: "k-leave is-pending" },
	{ label: __("Sick"), tile: "k-sick" },
	{ label: __("Home office"), tile: "k-home" },
	{ label: __("Public holiday"), tile: "k-holiday" },
])

const ICONS = { leave: "sun", sick: "thermometer", home: "home", holiday: "calendar" }

const summary = createResource({
	url: "hr_addon.api.employee_app.get_my_hours_summary",
	auto: true,
})

const vacationLeft = computed(() => vacationDaysLeft(leaveBalance.data))

const workdays = createResource({
	url: "hr_addon.api.employee_app.get_my_workdays",
})

// One view model per day of the month, with null for the blanks before day 1.
const cells = computed(() => {
	const start = cursor.value.startOf("month")
	const pad = (start.day() + 6) % 7
	const byDate = Object.fromEntries((workdays.data?.days || []).map((day) => [day.date, day]))
	const blanks = Array.from({ length: pad }, () => null)
	const days = Array.from({ length: start.daysInMonth() }, (_, index) => {
		const date = start.date(index + 1)
		const key = date.format("YYYY-MM-DD")
		return dayCell(byDate[key] || { date: key, status: "Off", needs_attention: false }, date)
	})
	const trailing = Array.from({ length: (7 - ((pad + days.length) % 7)) % 7 }, () => null)
	return [...blanks, ...days, ...trailing]
})

const dayCells = computed(() => cells.value.filter(Boolean))

function dayCell(day, date) {
	const look = dayLook(day)
	const isToday = date.isSame(dayjs(), "day")
	const hours = look.hours
	const target = Number(day.target_hours || 0)
	let label = look.label ? __(look.label) : ""
	if (look.pending) label = __("{0}, waiting", [label])
	if (label && hours && look.kind !== "missing") label = `${label} · ${hours.toFixed(2)} h`
	let hoursText = hours && !label ? `${hours.toFixed(2)} h` : ""
	if (isToday && hoursText) hoursText = __("{0} so far", [hoursText])
	return {
		...day,
		kind: look.kind,
		pending: look.pending,
		number: date.date(),
		weekdayLong: date.format("dddd"),
		isToday,
		label,
		hoursText,
		tile: ICONS[look.kind] ? [`k-${look.kind}`, look.pending && "is-pending"] : null,
		icon: ICONS[look.kind],
		meter: hours && (target || 8) ? `${Math.min(100, (hours / (target || 8)) * 100)}%` : "",
		title: `${date.format("ddd, D MMM")}${label || hoursText ? ` · ${label || hoursText}` : ""}`,
		classes: [
			look.kind === "off" && "is-off",
			look.kind === "holiday" && "is-holiday",
			look.kind === "missing" && "is-missing",
			date.isAfter(dayjs(), "day") && "is-future",
		],
	}
}

// The sidebar: this month from the hours summary, other months from their days.
const totals = computed(() => {
	const isThisMonth = cursor.value.isSame(dayjs(), "month")
	const name = cursor.value.format("MMMM")
	if (isThisMonth && summary.data) {
		const worked = Number(summary.data.month_actual || 0)
		const target = Number(summary.data.month_target || 0)
		return {
			title: __("{0} so far", [name]),
			worked,
			target,
			balance: Number(summary.data.month_balance ?? worked - target),
			percent: target ? Math.min(100, Math.round((worked / target) * 100)) : 0,
		}
	}
	const days = workdays.data?.days || []
	const today = dayjs().format("YYYY-MM-DD")
	const worked = days.reduce((sum, day) => sum + Number(day.actual_working_hours || 0), 0)
	const past = days.filter((day) => day.date < today)
	const target = (past.length ? past : days).reduce((sum, day) => sum + Number(day.target_hours || 0), 0)
	return {
		title: name,
		worked,
		target,
		balance: past.length ? worked - target : 0,
		percent: target ? Math.min(100, Math.round((worked / target) * 100)) : 0,
	}
})


const attentionDays = computed(() =>
	(workdays.data?.days || []).filter((day) => day.needs_attention)
)

function initialMonth() {
	const month = route.query.month
	const parsed = month ? dayjs(`${month}-01`) : null
	return parsed?.isValid() ? parsed.startOf("month") : dayjs().startOf("month")
}

function load() {
	workdays.submit({
		year: cursor.value.year(),
		month: cursor.value.month() + 1,
	})
}

function shiftMonth(offset) {
	const next = cursor.value.add(offset, "month")
	if (next.isAfter(dayjs().add(MONTHS_AHEAD, "month"), "month")) return
	cursor.value = next
}

function openDay(day) {
	const now = Date.now()
	if (lastOpenedDate === day.date && now - lastOpenedAt < 500) return
	lastOpenedDate = day.date
	lastOpenedAt = now
	router.push({ name: "WorkdayDayView", params: { date: day.date } })
}

let lastOpenedDate = ""
let lastOpenedAt = 0

const rangeIsSingleDay = computed(() => range.value && range.value.start === range.value.end)

const rangeDays = computed(() => {
	if (!range.value) return []
	return dayCells.value.filter((day) => day.date >= range.value.start && day.date <= range.value.end)
})

const rangeTitle = computed(() => {
	if (!range.value) return ""
	const start = dayjs(range.value.start)
	const end = dayjs(range.value.end)
	if (rangeIsSingleDay.value) return start.format("dddd, D MMM")
	return `${start.format("D MMM")} – ${end.format("D MMM")}`
})

const rangeHint = computed(() => {
	const total = rangeDays.value.length
	if (total <= 1) return __("Double-click to open this day, or tap another day to plan a period")
	return __("{0} days selected · tap a day to start over", [total])
})

let dragAnchor = null
let dragMoved = false

function setRange(a, b) {
	range.value = a <= b ? { start: a, end: b } : { start: b, end: a }
}

function inRange(date) {
	return Boolean(range.value) && date >= range.value.start && date <= range.value.end
}

function tapDay(day) {
	if (dragMoved) {
		dragMoved = false
		return
	}
	const current = range.value
	if (current && current.start === current.end) {
		if (day.date === current.start) {
			openDay(day)
			return
		}
		setRange(current.start, day.date)
		return
	}
	setRange(day.date, day.date)
}

function startDrag(day, event) {
	if (event.pointerType !== "mouse") return
	dragAnchor = day.date
	dragMoved = false
	dragging.value = true
}

function dragRange(day) {
	if (!dragging.value || day.date === dragAnchor) return
	dragMoved = true
	setRange(dragAnchor, day.date)
}

function stopDrag() {
	dragging.value = false
	setTimeout(() => (dragMoved = false), 0)
}

function clearRange() {
	range.value = null
	dragging.value = false
}

function plan(kind) {
	sheetKind.value = kind
	sheetOpen.value = true
}

function planRequest() {
	const today = dayjs()
	sheetDate.value = cursor.value.isAfter(today, "month")
		? cursor.value.format("YYYY-MM-DD")
		: today.format("YYYY-MM-DD")
	sheetKind.value = "leave"
	clearRange()
	sheetOpen.value = true
}

function onRequestSaved(request) {
	sheetOpen.value = false
	toast({
		title: __("Request sent"),
		icon: "check-circle",
		position: "bottom-center",
		iconClasses: "text-green-500",
	})
	clearRange()
	const month = dayjs(request?.from_date).startOf("month")
	if (month.isValid() && !month.isSame(cursor.value, "month")) cursor.value = month
	else load()
}

watch(cursor, () => {
	clearRange()
	load()
}, { immediate: true })

onMounted(() => window.addEventListener("pointerup", stopDrag))
onBeforeUnmount(() => window.removeEventListener("pointerup", stopDrag))
onIonViewWillEnter(() => {
	if (workdays.data) load()
})
</script>
