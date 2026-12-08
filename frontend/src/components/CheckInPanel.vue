<template>
	<div class="flex w-full flex-col gap-9">
		<div>
			<p class="hr-muted m-0 mb-1.5 text-sm">{{ dayjs().format("dddd, D MMMM YYYY") }}</p>
			<h1 class="hr-h1 hr-h1-lg">{{ greeting }}</h1>
		</div>

		<div class="flex flex-col gap-3.5">
			<div class="flex flex-wrap items-end justify-between gap-4">
				<div class="min-w-0">
					<slot name="today" />
				</div>
				<button
					v-if="settings.data?.allow_employee_checkin_from_mobile_app"
					id="open-checkin-modal"
					type="button"
					class="hr-btn hr-btn-primary hr-btn-lg w-full min-w-[150px] sm:w-auto"
					:disabled="!loaded"
					@click="handleEmployeeCheckin"
				>
					{{ loaded ? nextAction.label : __("Loading") }}
				</button>
			</div>
			<slot name="bar" />
			<div class="hr-muted text-sm">
				<template v-if="settings.data?.allow_employee_checkin_from_mobile_app && loaded && lastLog">
					<span v-if="checkedIn">{{ __("Checked in since {0}", [formatTimestamp(lastLog.time)]) }}</span>
					<span v-else>{{ __("Last {0} was at {1}", [__(lastLogType), formatTimestamp(lastLog.time)]) }}</span>
					<router-link :to="{ name: 'EmployeeCheckinListView' }" class="ml-3 font-medium text-[#1b7aad]">
						{{ __("View List") }}
					</router-link>
				</template>
				<span v-else-if="settings.data?.allow_employee_checkin_from_mobile_app && loaded">
					{{ __("Not checked in yet") }}
				</span>
			</div>
			<div
				v-if="settings.data?.allow_employee_checkin_from_mobile_app && loaded && forgotCheckout"
				class="hr-callout w-full text-sm"
				role="status"
			>
				<span>
					{{ __("Your check-in from {0} has no check-out.", [formatTimestamp(lastLog.time)]) }}
					<router-link
						:to="{ name: 'WorkdayDayView', params: { date: dayjs(lastLog.time).format('YYYY-MM-DD') } }"
						class="font-medium text-[#b4430b] underline underline-offset-2"
					>
						{{ __("Add the check-out") }}
					</router-link>
				</span>
			</div>
		</div>
	</div>

	<ion-modal
		v-if="settings.data?.allow_employee_checkin_from_mobile_app"
		ref="modal"
		trigger="open-checkin-modal"
		:initial-breakpoint="1"
		:breakpoints="[0, 1]"
		@willPresent="onModalOpen"
		@didDismiss="onModalClose"
	>
		<div class="h-120 w-full flex flex-col items-center justify-center gap-5 p-4 mb-5">
			<div class="flex flex-col gap-1.5 mt-2 items-center justify-center">
				<div class="font-bold text-xl">
					{{ now.format("HH:mm:ss") }}
				</div>
				<div class="font-medium text-gray-500 text-sm">
					{{ now.format("D MMM, YYYY") }}
				</div>
			</div>

			<template v-if="settings.data?.allow_geolocation_tracking">
				<span v-if="locationStatus" class="font-medium text-gray-500 text-sm">
					{{ locationStatus }}
				</span>

				<div class="rounded border-4 translate-z-0 block overflow-hidden w-full h-170">
					<iframe
						width="100%"
						height="170"
						frameborder="0"
						scrolling="no"
						marginheight="0"
						marginwidth="0"
						style="border: 0"
						:src="`https://maps.google.com/maps?q=${latitude},${longitude}&hl=en&z=15&amp;output=embed`"
					>
					</iframe>
				</div>
			</template>

			<Button
				:loading="saveCheckin.loading"
				variant="solid"
				class="w-full py-5 text-sm disabled:bg-gray-700"
				@click="submitLog(pendingAction.action)"
			>
				{{ __("Confirm {0}", [pendingAction.label]) }}
			</Button>
		</div>
	</ion-modal>
</template>

<script setup>
import { createListResource, createResource, toast, FeatherIcon } from "frappe-ui"
import { computed, inject, ref, onMounted, onBeforeUnmount } from "vue"
import { IonModal, modalController } from "@ionic/vue"

import { formatTimestamp } from "@/utils/formatters"
import { isDeskNote } from "@/utils/deskNotes"
import { useListUpdate } from "@/composables/realtime"
import { settings } from "@/data/settings"

const emit = defineEmits(["changed"])

const DOCTYPE = "Employee Checkin"
// An IN older than this is a forgotten check-out, not a shift still running.
// It is long enough for a late shift that ends after midnight.
const OPEN_SHIFT_HOURS = 16

const socket = inject("$socket")
const employee = inject("$employee")
const dayjs = inject("$dayjs")
const __ = inject("$translate")
const now = ref(dayjs())
const latitude = ref(0)
const longitude = ref(0)
const locationStatus = ref("")
let clock = null
let stopListUpdate = null

const checkins = createListResource({
	doctype: DOCTYPE,
	fields: ["name", "employee", "employee_name", "log_type", "time", "device_id"],
	filters: {
		employee: employee.data.name,
	},
	orderBy: "time desc, creation desc",
	pageLength: 1,
})

const saveCheckin = createResource({
	url: "hr_addon.api.employee_app.save_my_checkin",
})

function reload() {
	now.value = dayjs()
	return checkins.reload()
}
reload()

const loaded = computed(() => Array.isArray(checkins.data))

const lastLog = computed(() => checkins.data?.[0] || null)

const lastLogType = computed(() => {
	return lastLog.value?.log_type === "IN" ? "check-in" : "check-out"
})

const forgotCheckout = computed(() => {
	if (lastLog.value?.log_type !== "IN") return false
	return now.value.diff(dayjs(lastLog.value.time), "hour", true) >= OPEN_SHIFT_HOURS
})

// Greets by the time of day, without an emoji.
const greeting = computed(() => {
	const hour = now.value.hour()
	const name = employee?.data?.first_name || ""
	if (hour < 12) return __("Good morning, {0}", [name])
	if (hour < 18) return __("Good afternoon, {0}", [name])
	return __("Good evening, {0}", [name])
})

const checkedIn = computed(() => lastLog.value?.log_type === "IN" && !forgotCheckout.value)

const nextAction = computed(() => {
	return checkedIn.value
		? { action: "OUT", label: __("Check Out") }
		: { action: "IN", label: __("Check In") }
})

// What the open sheet confirms. Fixed when the sheet opens, so a list update
// arriving meanwhile cannot turn "Check In" into "Check Out" under the finger.
const pendingAction = ref(nextAction.value)

function onModalOpen() {
	pendingAction.value = nextAction.value
	now.value = dayjs()
	clearInterval(clock)
	clock = setInterval(() => (now.value = dayjs()), 1000)
}

function onModalClose() {
	clearInterval(clock)
	clock = null
}

function handleLocationSuccess(position) {
	latitude.value = position.coords.latitude
	longitude.value = position.coords.longitude

	locationStatus.value = [
		__("Latitude: {0}°", [Number(latitude.value).toFixed(5)]),
		__("Longitude: {0}°", [Number(longitude.value).toFixed(5)]),
	].join(", ")
}

function handleLocationError(error) {
	locationStatus.value = __("Unable to retrieve your location")
	if (error) locationStatus.value += `: ERROR(${error.code}): ${error.message}`
}

const fetchLocation = () => {
	if (!navigator.geolocation) {
		locationStatus.value = __("Geolocation is not supported by your current browser")
	} else {
		locationStatus.value = __("Locating...")
		navigator.geolocation.getCurrentPosition(handleLocationSuccess, handleLocationError)
	}
}

const handleEmployeeCheckin = () => {
	if (settings.data?.allow_geolocation_tracking) {
		fetchLocation()
	}
}

function afterSave() {
	modalController.dismiss()
	reload()
	emit("changed")
}

const submitLog = (logType) => {
	const actionLabel = logType === "IN" ? __("Check-in") : __("Check-out")

	saveCheckin.submit(
		{
			log_type: logType,
			// The moment of the confirm tap, not of opening the sheet.
			time: dayjs().format("YYYY-MM-DD HH:mm:ss"),
			latitude: latitude.value,
			longitude: longitude.value,
		},
		{
			onSuccess(data) {
				if (!data?.name) {
					toast({
						title: __("Error"),
						text: __("{0} failed!", [actionLabel]),
						icon: "alert-circle",
						position: "bottom-center",
						iconClasses: "text-red-500",
					})
					return
				}

				afterSave()
				toast({
					title: __("Success"),
					text: __("{0} successful!", [actionLabel]),
					icon: "check-circle",
					position: "bottom-center",
					iconClasses: "text-green-500",
				})
			},
			onError(error) {
				const messages = (error.messages?.length ? error.messages : [error.message]).filter(Boolean)
				const problems = messages.filter((message) => !isDeskNote(message))
				if (messages.length && !problems.length) {
					afterSave()
					return
				}

				// The punch may still be stored (or another device punched): show the real state.
				reload()
				for (const message of problems.length ? problems : [__("{0} failed!", [actionLabel])]) {
					toast({
						title: __("Error"),
						text: message || __("{0} failed!", [actionLabel]),
						icon: "alert-circle",
						position: "bottom-center",
						iconClasses: "text-red-500",
					})
				}
			},
		}
	)
}

onMounted(() => {
	// Punches also come from the Datafox terminal and from corrections in the workday view.
	stopListUpdate = useListUpdate(socket, DOCTYPE, () => {
		reload()
		emit("changed")
	})
})

onBeforeUnmount(() => {
	stopListUpdate?.()
	clearInterval(clock)
})

defineExpose({ reload })
</script>
