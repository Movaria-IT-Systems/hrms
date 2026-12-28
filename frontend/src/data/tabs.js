import { computed, markRaw } from "vue"

import HomeIcon from "@/components/icons/HomeIcon.vue"
import WorkdayIcon from "@/components/icons/WorkdayIcon.vue"
import TeamIcon from "@/components/icons/TeamIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import { tracksTime } from "@/data/timeTracking"

// The main pages, in order: in the header on a computer, at the bottom on a phone. Expenses and salary are left out while they are not used;
// their pages stay reachable by URL.
const TAB_ITEMS = [
	{ icon: markRaw(HomeIcon), title: "Home", route: "/home" },
	{ icon: markRaw(TeamIcon), title: "Team", route: "/team" },
	{ icon: markRaw(WorkdayIcon), title: "Workdays", route: "/workdays", timeTracking: true },
	{ icon: markRaw(LeaveIcon), title: "Leaves", route: "/dashboard/leaves" },
]

export const tabItems = computed(() => TAB_ITEMS.filter((item) => !item.timeTracking || tracksTime.value))

export function isActiveTab(item, path) {
	return path === item.route || path.startsWith(`${item.route}/`)
}
