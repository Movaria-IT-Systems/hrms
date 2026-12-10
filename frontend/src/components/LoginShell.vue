<template>
	<div class="ml-page">
		<section class="ml-hero">
			<div class="ml-hero-app">{{ app }}</div>
			<img class="ml-mark" :src="mark" alt="Movaria Data Management System" />
			<svg class="ml-wordmark" viewBox="0 0 380 62" role="img" aria-label="Movaria"><g transform="translate(-8 -8)"><polygon fill="#359AD1" points="191.348,70.571 214.988,14.959 206.387,14.959 186.525,61.679 165.34,24.73 159.699,14.959 150.555,14.959 182.492,70.571"/><path fill="#fff" d="M264.264,35.752v34.818h7.916c0-8.76,0-32.325,0-32.877c0-8.17,6.531-14.818,14.703-14.818 c8.168,0,14.814,6.648,14.814,14.818c0,7.158-5.102,13.146-11.859,14.52l0.566,0.994l1.846,3.247l1.631,2.870 c0.008-0.002,0.016-0.006,0.023-0.008l6.504,11.254h9.143l-8.658-14.98c5.307-4.161,8.721-10.627,8.721-17.896 c0-12.556-10.176-22.734-22.730-22.734C274.977,14.959,265.250,24.106,264.264,35.752z"/><polygon fill="#fff" points="205.205,70.571 225.109,23.803 251.965,70.571 261.092,70.571 229.16,14.959 220.27,14.959 196.602,70.571"/><polygon fill="#fff" points="335.594,70.571 355.497,23.803 382.35,70.571 391.479,70.571 359.547,14.959 350.657,14.959 326.991,70.571"/><polygon fill="#fff" points="322.915,70.571 322.807,14.959 314.891,14.959 314.999,70.571"/><path fill="#fff" d="M131.545,14.959h-2.381c-7.355,0.311-13.971,3.469-18.777,8.403l-4.83-8.403h-8.891L76.662,62.022 L49.639,14.959H40.75L17.082,70.571h8.602L45.59,23.803l26.854,46.768h0.584h8.545h0.057l19.881-46.768l3.838,6.68 c-1.836,3.717-2.873,7.9-2.873,12.328c0,14.516,11.096,26.442,25.268,27.76h0.646h4.576c1.416-0.131,2.803-0.368,4.148-0.703 c12.133-3.022,21.123-13.99,21.123-27.057C158.236,27.811,146.391,15.584,131.545,14.959z M110.391,42.811 c0-1.055,0.107-2.083,0.266-3.094l12.463,21.686C115.682,58.497,110.391,51.268,110.391,42.811z M132.934,62.595l-18.367-31.958 c3.654-4.729,9.363-7.791,15.787-7.791c11.01,0,19.967,8.956,19.967,19.965C150.320,52.946,142.727,61.323,132.934,62.595z"/></g></svg>
			<div class="ml-tagline">THE POWER OF CARGO MOBILITY</div>
		</section>
		<section class="ml-side">
			<div class="ml-form">
				<div class="ml-brand">
					<img :src="mark" alt="" />
					<span>{{ app }}</span>
				</div>
				<h1 class="ml-title">{{ title }}</h1>
				<p class="ml-sub">{{ subtitle }}</p>
				<p class="ml-app-line">{{ app }}</p>
				<template v-if="quickLogin?.registered">
					<a class="ml-btn ml-btn-dark ml-btn-lg" :href="quickLoginUrl">
						<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><rect x="8" y="8" width="3" height="3" /><rect x="13" y="8" width="3" height="3" /><rect x="8" y="13" width="3" height="3" /><path d="M13 13h3v3" /></svg>
						Quick Login mit Badge oder Handy
					</a>
					<p class="ml-hint">{{ deviceLine }}</p>
					<div class="ml-divider">oder mit Passwort</div>
				</template>
				<slot />
				<p class="ml-foot">Movaria DMS</p>
			</div>
		</section>
	</div>
</template>

<script setup>
// The Movaria login layout, shared by the login screens of the DMS apps.
// The same component lives in the HR app, Planning Holistic and MIRA; change them together.
import { computed } from "vue"
import "./movaria-login.css"

const props = defineProps({
	app: { type: String, required: true },
	mark: { type: String, required: true },
	title: { type: String, default: "Willkommen zurück" },
	subtitle: { type: String, default: "Melde dich mit deinem DMS-Konto an." },
	// device_info of a quick login device, or null
	quickLogin: { type: Object, default: null },
	quickLoginUrl: { type: String, default: "/quick-login" },
})

const deviceLine = computed(() =>
	["Badge-QR-Code in die Kamera halten", [props.quickLogin?.device_name, props.quickLogin?.location].filter(Boolean).join(", ")]
		.filter(Boolean)
		.join(" · ")
)
</script>
