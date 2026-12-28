<template>
	<ion-page>
		<ion-header class="ion-no-border app-shell-header">
			<div class="brand-bar w-full app-shell text-white">
				<div class="flex flex-row items-center justify-between gap-3 px-4 py-2">
					<div class="flex min-w-0 flex-row items-center gap-3">
						<router-link
							:to="{ name: 'Home' }"
							class="inline-flex shrink-0 items-center"
							aria-label="Movaria"
						>
							<Wordmark class="h-7 mix-blend-screen sm:h-8" />
						</router-link>
						<h2 v-if="props.pageTitle" class="truncate text-sm font-medium text-gray-300">
							{{ props.pageTitle }}
						</h2>
						<nav class="hr-topnav hidden md:flex" :aria-label="__('Main')">
							<a
								v-for="item in tabItems"
								:key="item.route"
								:href="router.resolve(item.route).href"
								:class="isActiveTab(item, route.path) && 'is-active'"
								:aria-current="isActiveTab(item, route.path) ? 'page' : undefined"
								@click.exact.prevent="open(item)"
							>
								<component :is="item.icon" class="h-[18px] w-[18px]" aria-hidden="true" />
								{{ __(item.title) }}
							</a>
						</nav>
					</div>
					<div class="flex shrink-0 flex-row items-center gap-3">
						<span v-if="displayName" class="hidden max-w-[8rem] truncate text-sm text-gray-300 sm:inline">
							{{ displayName }}
						</span>
						<router-link
							:to="{ name: 'GuideView' }"
							class="flex flex-col items-center text-gray-300"
							:aria-label="__('How this app works')"
						>
							<FeatherIcon name="help-circle" class="h-6 w-6" />
						</router-link>
						<router-link
							:to="{ name: 'Notifications' }"
							v-slot="{ navigate }"
							class="flex flex-col items-center text-gray-300"
						>
							<span class="relative inline-block" @click="navigate">
								<FeatherIcon name="bell" class="h-6 w-6" />
								<span
									v-if="unreadNotificationsCount.data"
									class="absolute top-0 end-0.5 inline-block w-2 h-2 bg-red-600 rounded-full border border-gray-900"
								>
								</span>
							</span>
						</router-link>
						<router-link
							:to="{ name: 'Profile' }"
							class="flex flex-col items-center"
						>
							<Avatar
								:image="user.data.user_image"
								:label="user.data.first_name"
								size="xl"
							/>
						</router-link>
					</div>
				</div>
			</div>
		</ion-header>

		<ion-content class="ion-no-padding app-shell-content" :scroll-y="!fill">
			<div class="flex flex-col w-full app-shell" :class="fill ? 'h-full' : 'min-h-full'">
				<slot name="body"></slot>
			</div>
		</ion-content>
		<slot name="overlay"></slot>
	</ion-page>
</template>

<script setup>
import { useRoute, useRouter } from "vue-router"
import { IonHeader, IonContent, IonPage, useIonRouter } from "@ionic/vue"
import { FeatherIcon, Avatar } from "frappe-ui"

import { unreadNotificationsCount } from "@/data/notifications"
import { isActiveTab, tabItems } from "@/data/tabs"

import { computed, inject } from "vue"
import Wordmark from "@/components/Wordmark.vue"

const user = inject("$user")
const displayName = computed(() => user.data?.full_name || user.data?.first_name || "")

const route = useRoute()
const router = useRouter()
const ionRouter = useIonRouter()

// Main pages switch without the slide of a detail page.
function open(item) {
	if (!isActiveTab(item, route.path)) ionRouter.navigate(item.route, "none", "push")
}

const props = defineProps({
	// The page uses exactly the window and scrolls inside itself.
	fill: {
		type: Boolean,
		default: false,
	},
	pageTitle: {
		type: String,
		required: false,
		default: "",
	},
})
</script>
