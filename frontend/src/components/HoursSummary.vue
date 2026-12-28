<template>
	<div class="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 xl:grid-cols-4">
		<VacationLeft :vacation="vacation" />
		<div>
			<div class="hr-label">{{ __("Overtime balance") }}</div>
			<div v-if="summary?.overtime_enabled" class="hr-fig" :class="balanceClass(summary.overtime_balance)">
				{{ formatBalance(summary.overtime_balance) }}
			</div>
			<div v-else class="hr-muted text-sm">{{ __("Not enabled") }}</div>
		</div>
		<div>
			<div class="hr-label">{{ monthLabel }}</div>
			<div class="hr-fig">{{ formatHours(summary?.month_actual) }}</div>
			<div class="hr-muted text-sm">
				{{ __("of {0} so far", [formatHours(summary?.month_target)]) }}
				<span v-if="Number(summary?.month_balance)" class="ml-1.5" :class="balanceClass(summary.month_balance)">
					{{ formatBalance(summary.month_balance) }}
				</span>
			</div>
		</div>
		<div>
			<div class="hr-label">{{ __("This year") }}</div>
			<div class="hr-fig">{{ formatHours(summary?.year_actual) }}</div>
			<div class="hr-muted text-sm">{{ __("of {0}", [formatHours(summary?.year_target)]) }}</div>
		</div>
	</div>
</template>

<script setup>
import { computed, inject } from "vue"

import VacationLeft from "@/components/VacationLeft.vue"
import { formatBalance, formatHours } from "@/utils/hours"

defineProps({
	// The data of get_my_vacation.
	vacation: { type: Object, default: null },
	// The data of get_my_hours_summary, loaded by the page.
	summary: {
		type: Object,
		required: false,
		default: null,
	},
})

const dayjs = inject("$dayjs")

const monthLabel = computed(() => dayjs().format("MMMM"))

function balanceClass(value) {
	return Number(value || 0) < 0 ? "hr-warn" : ""
}
</script>
