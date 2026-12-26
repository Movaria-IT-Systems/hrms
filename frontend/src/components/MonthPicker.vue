<template>
	<div ref="root" class="relative">
		<div class="hr-monthpick" role="group" :aria-label="__('Month')">
			<button type="button" :aria-label="__('Previous month')" @click="emit('update:modelValue', modelValue.subtract(1, 'month'))">
				<FeatherIcon name="chevron-left" class="h-[18px] w-[18px]" />
			</button>
			<button
				type="button"
				class="hr-monthpick-label"
				aria-haspopup="dialog"
				:aria-expanded="open ? 'true' : 'false'"
				@click="toggle"
			>
				<span aria-live="polite">{{ modelValue.format("MMMM YYYY") }}</span>
				<FeatherIcon name="chevron-down" class="h-4 w-4" />
			</button>
			<button
				type="button"
				:aria-label="__('Next month')"
				:disabled="!!max && !modelValue.isBefore(max, 'month')"
				@click="emit('update:modelValue', modelValue.add(1, 'month'))"
			>
				<FeatherIcon name="chevron-right" class="h-[18px] w-[18px]" />
			</button>
		</div>

		<div v-if="open" class="hr-monthmenu" role="dialog" :aria-label="__('Choose a month')">
			<div class="flex items-center justify-between">
				<button type="button" class="hr-icon-btn" :aria-label="__('Previous year')" @click="year -= 1">
					<FeatherIcon name="chevron-left" class="h-[18px] w-[18px]" />
				</button>
				<span class="text-[15px] font-semibold tabular-nums">{{ year }}</span>
				<button
					type="button"
					class="hr-icon-btn disabled:opacity-40"
					:aria-label="__('Next year')"
					:disabled="!!max && year >= max.year()"
					@click="year += 1"
				>
					<FeatherIcon name="chevron-right" class="h-[18px] w-[18px]" />
				</button>
			</div>
			<div class="mt-2 grid grid-cols-3 gap-1">
				<button
					v-for="month in months"
					:key="month.index"
					type="button"
					class="hr-monthmenu-month"
					:class="{ 'is-picked': month.picked, 'is-now': month.now }"
					:aria-pressed="month.picked ? 'true' : 'false'"
					:disabled="month.disabled"
					@click="pick(month.index)"
				>
					{{ month.label }}
				</button>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, inject, onBeforeUnmount, ref, watch } from "vue"
import { FeatherIcon } from "frappe-ui"

const props = defineProps({
	// The first day of the shown month, as a dayjs value.
	modelValue: { type: Object, required: true },
	// The last month that can be shown, as a dayjs value; none means no limit.
	max: { type: Object, default: null },
})
const emit = defineEmits(["update:modelValue"])

const __ = inject("$translate")
const dayjs = inject("$dayjs")
const root = ref(null)
const open = ref(false)
const year = ref(props.modelValue.year())

const months = computed(() => {
	const today = dayjs()
	return Array.from({ length: 12 }, (_, index) => {
		const date = dayjs().year(year.value).month(index).startOf("month")
		return {
			index,
			label: date.format("MMM"),
			picked: date.isSame(props.modelValue, "month"),
			now: date.isSame(today, "month"),
			disabled: !!props.max && date.isAfter(props.max, "month"),
		}
	})
})

function toggle() {
	year.value = props.modelValue.year()
	open.value = !open.value
}

function pick(index) {
	emit("update:modelValue", dayjs().year(year.value).month(index).startOf("month"))
	open.value = false
}

function onPointerDown(event) {
	if (root.value && !root.value.contains(event.target)) open.value = false
}
function onKey(event) {
	if (event.key === "Escape") open.value = false
}

watch(open, (isOpen) => {
	if (isOpen) {
		document.addEventListener("pointerdown", onPointerDown)
		document.addEventListener("keydown", onKey)
	} else {
		document.removeEventListener("pointerdown", onPointerDown)
		document.removeEventListener("keydown", onKey)
	}
})
onBeforeUnmount(() => {
	document.removeEventListener("pointerdown", onPointerDown)
	document.removeEventListener("keydown", onKey)
})
</script>
