<template>
	<div class="flex w-full flex-col gap-8">
		<VacationLeft :vacation="vacation" large />
		<div class="flex flex-wrap gap-2">
			<button type="button" class="hr-btn hr-btn-primary hr-btn-lg w-full justify-center sm:w-auto" @click="plan('leave')">
				<FeatherIcon name="sun" class="h-[18px] w-[18px]" />
				{{ __("Plan vacation") }}
			</button>
			<button type="button" class="hr-btn hr-btn-outline hr-btn-lg w-full justify-center sm:w-auto" @click="plan('home_office')">
				<FeatherIcon name="home" class="h-[18px] w-[18px]" />
				{{ __("Home office") }}
			</button>
			<button type="button" class="hr-btn hr-btn-outline hr-btn-lg w-full justify-center sm:w-auto" @click="plan('sick')">
				<FeatherIcon name="thermometer" class="h-[18px] w-[18px]" />
				{{ __("Report sick") }}
			</button>
		</div>
		<div class="flex flex-col gap-1.5">
			<h2 class="hr-h2">{{ __("Coming up") }}</h2>
			<div v-if="!coming.length" class="hr-muted text-sm">{{ __("Nothing planned.") }}</div>
			<button v-for="row in coming" :key="row.name" type="button" class="lv-row w-full text-left" @click="open(row)">
				<span class="tt-dot" :class="[`k-${row.kind}`, row.docstatus === 0 && 'is-pending']" aria-hidden="true"></span>
				<span class="min-w-0 grow truncate text-[15px]">{{ LABELS[row.kind] }}</span>
				<span class="hr-muted whitespace-nowrap text-sm tabular-nums">
					{{ whenOf(row) }}<template v-if="row.docstatus === 0"> · {{ __("waiting") }}</template>
				</span>
			</button>
		</div>
		<RequestSheet
			:open="sheet.open"
			:initialKind="sheet.kind"
			:request="sheet.request"
			@close="sheet.open = false"
			@saved="onChanged"
			@deleted="onChanged"
		/>
	</div>
</template>

<script setup>
import { computed, inject, reactive } from "vue"
import { FeatherIcon } from "frappe-ui"

import RequestSheet from "@/components/RequestSheet.vue"
import VacationLeft from "@/components/VacationLeft.vue"

const props = defineProps({
	// The data of get_my_vacation and get_my_requests, loaded by the page.
	vacation: { type: Object, default: null },
	requests: { type: Array, default: () => [] },
})
const emit = defineEmits(["changed"])

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const sheet = reactive({ open: false, kind: "leave", request: null })

const LABELS = { leave: __("Vacation"), sick: __("Sick"), home: __("Home office") }

const coming = computed(() => {
	const today = dayjs().format("YYYY-MM-DD")
	return props.requests
		.filter((row) => row.to_date >= today && row.docstatus < 2 && !["Rejected", "Cancelled"].includes(row.status))
		.sort((a, b) => a.from_date.localeCompare(b.from_date))
		.slice(0, 5)
})

function whenOf(row) {
	const start = dayjs(row.from_date)
	const end = dayjs(row.to_date)
	if (row.from_date === row.to_date) return start.format("ddd D MMM")
	return `${start.format(start.isSame(end, "month") ? "D" : "D MMM")}–${end.format("D MMM")}`
}

function plan(kind) {
	Object.assign(sheet, { kind, request: null, open: true })
}

function open(row) {
	const kind = row.kind === "home" ? "home_office" : row.kind
	Object.assign(sheet, { kind, request: { kind: row.request_kind, name: row.name }, open: true })
}

function onChanged() {
	sheet.open = false
	emit("changed")
}
</script>
