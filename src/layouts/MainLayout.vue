<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useStudentsStore } from "../stores/students";
import { useAuthStore } from "../stores/auth";
import { useUiStore } from "../stores/ui";

const leftDrawerOpen = ref(false);

const store = useStudentsStore();
const auth = useAuthStore();
const uiStore = useUiStore();
const router = useRouter();

onMounted(() => {
	store.loadStudents();
});

function onLogout() {
	auth.logout();
	router.push({ name: "login" });
}

function toggleDark() {
	uiStore.toggleDarkMode();
}

const links = [
	{ label: "Главная", icon: "home", to: "/", exact: true },
	{ label: "Студенты", icon: "people", to: "/students" },
	{ label: "О курсе", icon: "info", to: "/about" },
];
</script>

<template>
	<q-layout view="lHh Lpr lFf">
		<q-header elevated class="bg-primary text-white">
			<q-toolbar>
				<q-btn
					flat
					round
					icon="menu"
					@click="leftDrawerOpen = !leftDrawerOpen"
				/>

				<q-toolbar-title> Управление студентами </q-toolbar-title>

				<q-btn
					flat
					round
					:icon="
						uiStore.darkMode === 'auto'
							? 'brightness_auto'
							: uiStore.darkMode === 'dark'
								? 'light_mode'
								: 'dark_mode'
					"
					:aria-label="
						uiStore.darkMode === 'auto'
							? 'Автоматическая тема'
							: uiStore.darkMode === 'dark'
								? 'Тёмная тема'
								: 'Светлая тема'
					"
					@click="toggleDark"
				>
					<q-tooltip>
						Тема:
						{{
							uiStore.darkMode === "auto"
								? "Авто"
								: uiStore.darkMode === "dark"
									? "Тёмная"
									: "Светлая"
						}}
					</q-tooltip>
				</q-btn>

				<div v-if="auth.isAuthenticated" class="q-mr-md">
					{{ auth.user.name }}
				</div>

				<q-btn
					v-if="auth.isAuthenticated"
					flat
					label="Выйти"
					@click="onLogout"
				/>
			</q-toolbar>
		</q-header>

		<q-drawer v-model="leftDrawerOpen" show-if-above bordered>
			<q-list>
				<q-item
					v-for="link in links"
					:key="link.to"
					clickable
					:to="link.to"
					:exact="link.exact"
				>
					<q-item-section avatar>
						<q-icon :name="link.icon" />
					</q-item-section>

					<q-item-section>
						{{ link.label }}
					</q-item-section>
				</q-item>
			</q-list>
		</q-drawer>

		<q-page-container>
			<q-banner v-if="store.error" class="bg-red-1 text-negative">
				{{ store.error }}

				<template #action>
					<q-btn
						flat
						color="negative"
						label="Повторить"
						@click="store.loadStudents()"
					/>
				</template>
			</q-banner>

			<router-view />
		</q-page-container>
	</q-layout>
</template>
