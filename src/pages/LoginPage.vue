<script setup>
import { ref, onBeforeUnmount } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "../stores/auth";

const username = ref("");
const password = ref("");
const errorMessage = ref("");
const loading = ref(false);

const failedAttempts = ref(0);
const locked = ref(false);

let lockTimer = null;

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

async function onSubmit() {
	if (loading.value || locked.value) return;

	errorMessage.value = "";
	loading.value = true;

	try {
		await auth.login(username.value, password.value);

		failedAttempts.value = 0;

		router.push(route.query.redirect || "/students");
	} catch (err) {
		errorMessage.value = err.message;

		if (err.message === "Неверный логин или пароль") {
			failedAttempts.value++;

			if (failedAttempts.value >= 3) {
				locked.value = true;
				errorMessage.value = "";

				lockTimer = setTimeout(() => {
					locked.value = false;
					failedAttempts.value = 0;
					lockTimer = null;
				}, 10000);
			}
		}
	} finally {
		loading.value = false;
	}
}

onBeforeUnmount(() => {
	if (lockTimer) {
		clearTimeout(lockTimer);
	}
});
</script>

<template>
	<q-page class="flex flex-center">
		<q-card style="width: 320px">
			<q-card-section>
				<div class="text-h6">Вход в систему</div>
			</q-card-section>

			<q-form @submit="onSubmit" class="q-gutter-md q-pa-md">
				<q-input
					v-model="username"
					label="Логин"
					:rules="[(v) => !!v || 'Введите логин']"
					:disable="loading || locked"
				/>

				<q-input
					v-model="password"
					label="Пароль"
					type="password"
					:rules="[(v) => !!v || 'Введите пароль']"
					:disable="loading || locked"
				/>

				<div v-if="errorMessage" class="text-negative">
					{{ errorMessage }}
				</div>

				<div v-if="locked" class="text-negative">
					Вход заблокирован на 10 секунд.
				</div>

				<q-btn
					label="Войти"
					type="submit"
					color="primary"
					class="full-width"
					:loading="loading"
					:disable="loading || locked"
				/>
			</q-form>
		</q-card>
	</q-page>
</template>
