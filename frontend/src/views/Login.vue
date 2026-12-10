<template>
	<ion-page>
		<ion-content>
			<div
				v-if="resetPassword.showDialog"
				class="flex h-screen w-screen flex-col bg-white"
			>
				<header class="flex items-center justify-between px-6 py-4">
					<div class="text-lg font-semibold text-gray-900">
						{{ __("Reset Password") }}
					</div>
					<button
						type="button"
						class="text-sm text-gray-600 hover:text-gray-900 underline"
						@click="resetPassword.showDialog = false"
					>
						{{ __("Back to Login") }}
					</button>
				</header>
				<div class="flex flex-1 flex-col items-center justify-center px-8 text-center">
					<p class="text-gray-700">
						{{ __("Your password has expired. Please reset your password to continue") }}
					</p>
					<a
						class="mt-6 inline-flex items-center justify-center gap-2 transition-colors focus:outline-none text-white bg-gray-900 hover:bg-gray-800 active:bg-gray-700 focus-visible:ring focus-visible:ring-gray-400 h-9 text-base px-4 rounded"
						:href="resetPassword.link"
						target="_blank"
					>
						{{ __("Go to Reset Password page") }}
					</a>
				</div>
			</div>

			<LoginShell
				v-else
				app="Movaria HR"
				mark="/assets/hrms/images/movaria-dms-mark.png"
				:quick-login="quickLogin.data"
				:quick-login-url="QUICK_LOGIN_URL"
			>
				<form v-if="!user_pass_login_disabled.data" class="ml-fields" @submit.prevent="submit">
					<label class="ml-label" for="ml-email">E-Mail</label>
					<input
						id="ml-email"
						v-model="email"
						class="ml-input"
						type="text"
						autocomplete="username"
						placeholder="name@movaria.de"
					/>
					<label class="ml-label" for="ml-password">Passwort</label>
					<input
						id="ml-password"
						v-model="password"
						class="ml-input"
						type="password"
						autocomplete="current-password"
						placeholder="Passwort"
					/>
					<router-link
						:to="{ name: 'ForgotPassword', query: email ? { email } : {} }"
						class="ml-link ml-forgot"
					>
						Passwort vergessen?
					</router-link>
					<p v-if="errorMessage" class="ml-error">{{ errorMessage }}</p>
					<button
						class="ml-btn"
						:class="{ 'ml-btn-dark': !quickLogin.data?.registered }"
						:disabled="session.login.loading"
					>
						{{ session.login.loading ? "Anmelden …" : "Anmelden" }}
					</button>
				</form>

				<template v-if="authProviders.data?.length">
					<div v-if="!user_pass_login_disabled.data" class="ml-divider" style="margin: 26px 0 16px">oder</div>
					<a
						v-for="provider in authProviders.data"
						:key="provider.name"
						class="ml-btn"
						style="margin-bottom: 10px"
						:href="provider.auth_url"
					>
						<img class="h-4 w-4" :src="provider.icon" :alt="provider.provider_name" />
						<span>Mit {{ provider.provider_name }} anmelden</span>
					</a>
				</template>
				<p v-else-if="user_pass_login_disabled.data" class="ml-note">
					Es ist keine Anmeldung möglich. Bitte wende dich an die Administration.
				</p>
			</LoginShell>
			<Dialog v-model="otp.showDialog">
				<template #body-title>
					<h2 class="text-lg font-bold">{{ __("OTP Verification") }}</h2>
				</template>
				<template #body-content>
					<p class="mb-4" v-if="otp.verification.prompt">
						{{ otp.verification.prompt }}
					</p>

					<form class="flex flex-col space-y-4" @submit.prevent="submit">
						<Input
							:label="__('OTP Code')"
							type="text"
							placeholder="000000"
							v-model="otp.code"
							autocomplete="one-time-code"
						/>
						<ErrorMessage :message="errorMessage" />
						<Button
							:loading="session.otp.loading"
							variant="solid"
							class="disabled:bg-gray-700 disabled:text-white !mt-6"
						>
							{{ __("Verify") }}
						</Button>
					</form>
				</template>
			</Dialog>
		</ion-content>
	</ion-page>
</template>

<script setup>
import { IonPage, IonContent } from "@ionic/vue"
import { inject, reactive, ref } from "vue"
import { Input, Button, ErrorMessage, Dialog, createResource } from "frappe-ui"

import LoginShell from "@/components/LoginShell.vue"
import { QUICK_LOGIN_URL, isQuickLoginDevice } from "@/data/quickLogin"

const email = ref(null)
const password = ref(null)
const errorMessage = ref("")

const resetPassword = reactive({
	showDialog: false,
	link: "",
})
const otp = reactive({
	showDialog: false,
	tmp_id: "",
	code: "",
	verification: {},
})

const session = inject("$session")
const __ = inject("$translate")

async function submit(e) {
	try {
		let response
		if (otp.showDialog) {
			response = await session.otp(otp.tmp_id, otp.code)
		} else {
			response = await session.login(email.value, password.value)
		}

		if (response.message === "Password Reset") {
			resetPassword.showDialog = true
			resetPassword.link = response.redirect_to
		} else {
			resetPassword.showDialog = false
			resetPassword.link = ""
		}

		// OTP verification
		if (response.verification) {
			if (response.verification.setup) {
				otp.showDialog = true
				otp.tmp_id = response.tmp_id
				otp.verification = response.verification
			} else {
				// Don't bother handling impossible OTP setup (e.g. no phone number).
				window.open("/login?redirect-to=" + encodeURIComponent(window.location.pathname), "_blank")
			}
		}
	} catch (error) {
		errorMessage.value = error.messages.join("\n")
	}
}

const user_pass_login_disabled = createResource({
	url: "hrms.api.system_settings.get_user_pass_login_disabled",
	method: 'GET',
	initialData: 1,
	auto: true,
})

// Only a registered device shows the quick login button; the cookie avoids asking on every other device.
const quickLogin = createResource({
	url: "mph.mph.api.quick_login.device_info",
	auto: isQuickLoginDevice(),
})

const authProviders = createResource({
	url: "hrms.api.oauth.oauth_providers",
	auto: true,
})
</script>
