<template>
	<nav
		class="app-shell flex justify-around border-t border-gray-200 bg-white py-2 standalone:pb-safe-bottom dark:border-gray-700 dark:bg-gray-800"
		:aria-label="__('Main')"
	>
		<router-link
			v-for="item in tabItems"
			:key="item.route"
			:to="item.route"
			class="flex flex-1 flex-col items-center space-y-1.5 text-xs transition active:scale-95"
			:class="
				item.key === active
					? 'font-semibold text-gray-900 dark:text-white'
					: 'font-normal text-gray-500 dark:text-gray-400'
			"
			:aria-current="item.key === active ? 'page' : undefined"
		>
			<component :is="item.icon" class="h-5 w-5" />
			<div>{{ item.title }}</div>
		</router-link>
	</nav>
</template>

<script setup>
import { inject } from "vue"

import HomeIcon from "@/components/icons/HomeIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import ExpenseIcon from "@/components/icons/ExpenseIcon.vue"
import SalaryIcon from "@/components/icons/SalaryIcon.vue"
import AttendanceIcon from "@/components/icons/AttendanceIcon.vue"

// The bottom tabs for pages outside the tabbed view (team calendar, workdays),
// so there is always a way back. active names the section the page belongs to.
defineProps({
	active: {
		type: String,
		required: false,
		default: "",
	},
})

const __ = inject("$translate")

const tabItems = [
	{ key: "home", icon: HomeIcon, title: __("Home"), route: "/home" },
	{ key: "attendance", icon: AttendanceIcon, title: __("Attendance"), route: "/dashboard/attendance" },
	{ key: "leaves", icon: LeaveIcon, title: __("Leaves"), route: "/dashboard/leaves" },
	{ key: "expenses", icon: ExpenseIcon, title: __("Expenses"), route: "/dashboard/expense-claims" },
	{ key: "salary", icon: SalaryIcon, title: __("Salary"), route: "/dashboard/salary-slips" },
]
</script>
