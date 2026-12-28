<template>
	<div>
		<div class="hr-label">{{ __("Vacation left") }}</div>
		<template v-if="vacation?.has_allocation">
			<div class="flex items-baseline gap-2.5">
				<span :class="large ? 'hr-big' : 'hr-fig'">{{ formatDays(vacation.remaining) }}</span>
				<span v-if="large" class="hr-muted text-lg">{{ allowance }}</span>
			</div>
			<div v-if="!large || waiting" class="hr-muted text-sm">
				<template v-if="!large">{{ allowance }}</template>
				<span v-if="waiting" :class="!large && 'ml-1.5'">{{ __("{0} waiting", [formatDays(waiting)]) }}</span>
			</div>
		</template>
		<div v-else class="hr-muted text-sm">{{ vacation ? __("No vacation days allocated yet. Ask HR.") : "–" }}</div>
	</div>
</template>

<script setup>
import { computed, inject } from "vue"

import { formatDays } from "@/utils/hours"

const props = defineProps({
	// The data of get_my_vacation.
	vacation: { type: Object, default: null },
	large: { type: Boolean, default: false },
})

const __ = inject("$translate")
const waiting = computed(() => Number(props.vacation?.pending || 0))
const allowance = computed(() => __("of {0} days", [formatDays(props.vacation?.allocated)]))
</script>
