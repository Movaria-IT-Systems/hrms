import { markRaw } from "vue"

import HomeIcon from "@/components/icons/HomeIcon.vue"
import WorkdayIcon from "@/components/icons/WorkdayIcon.vue"
import TeamIcon from "@/components/icons/TeamIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"

// The bottom tabs, in order. Expenses and salary are left out while they are not used;
// their pages stay reachable by URL.
export const TAB_ITEMS = [
	{ icon: markRaw(HomeIcon), title: "Home", route: "/home" },
	{ icon: markRaw(WorkdayIcon), title: "Workdays", route: "/workdays" },
	{ icon: markRaw(TeamIcon), title: "Team", route: "/team" },
	{ icon: markRaw(LeaveIcon), title: "Leaves", route: "/dashboard/leaves" },
]
