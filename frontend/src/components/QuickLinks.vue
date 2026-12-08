<template>
	<nav class="hr-links flex w-full min-w-0 flex-col" :aria-label="title || __('Quick Links')">
		<h2 class="hr-h2 px-3">{{ title || __("Quick Links") }}</h2>
		<template v-for="group in sections" :key="group.title">
			<h3 v-if="group.title" class="hr-label px-3 pb-1.5 pt-6">{{ group.title }}</h3>
			<router-link v-for="link in group.items" :key="link.title" class="hr-link" :to="{ name: link.route }">
				<component :is="link.icon" class="hr-link-icon h-[18px] w-[18px] shrink-0" aria-hidden="true" />
				<span class="flex grow items-baseline gap-2">
					{{ link.title }}
					<span v-if="link.beta" class="hr-beta">{{ __("Beta") }}</span>
				</span>
				<span v-if="link.badges?.length" class="inline-flex items-center gap-1">
					<KindBadge v-for="badge in link.badges" :key="badge.kind" :kind="badge.kind" :count="badge.count" />
				</span>
			</router-link>
		</template>
	</nav>
</template>

<script setup>
import { computed } from "vue"

import KindBadge from "@/components/KindBadge.vue"

const props = defineProps({
	title: {
		type: String,
		required: false,
		default: "",
	},
	// Either a flat list of links or groups of { title, items }.
	items: {
		type: Array,
		required: false,
		default: () => [],
	},
	groups: {
		type: Array,
		required: false,
		default: null,
	},
})

const sections = computed(() => props.groups || [{ title: "", items: props.items }])
</script>
