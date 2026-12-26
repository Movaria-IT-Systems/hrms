<template>
	<ion-tab-bar
		slot="bottom"
		class="app-shell border-t border-gray-200 bg-white py-2 pb-2 shadow-none standalone:pb-safe-bottom dark:border-gray-700 dark:bg-gray-800"
	>
		<ion-tab-button
			v-for="item in tabItems"
			:key="item.title"
			:tab="item.title"
			:href="item.route"
			:class="[
				'bg-white text-xs space-y-1.5 transition active:scale-95 dark:bg-gray-800',
				route.path === item.route || route.path.startsWith(`${item.route}/`)
					? 'font-semibold text-gray-900 dark:text-white'
					: 'font-normal text-gray-500 dark:text-gray-400',
			]"
		>
			<component :is="item.icon" class="h-5 w-5" />
			<div>{{ item.title }}</div>
		</ion-tab-button>
	</ion-tab-bar>
</template>

<script setup>
import { useRoute } from "vue-router"
import { IonTabBar, IonTabButton } from "@ionic/vue"
import { inject } from "vue"

import { TAB_ITEMS } from "@/data/tabs"

const __ = inject("$translate")

const route = useRoute()

const tabItems = TAB_ITEMS.map((item) => ({ ...item, title: __(item.title) }))
</script>
