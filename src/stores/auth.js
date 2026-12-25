import { defineStore } from "pinia";
import { computed } from "vue";
import { useLocalStorage } from "@vueuse/core";
import { findUser } from "../services/auth";

export const useAuthStore = defineStore("auth", () => {
	const user = useLocalStorage("auth-user", null);

	const isAuthenticated = computed(() => user.value !== null);

	async function login(username, password) {
		const found = await findUser(username, password);

		if (!found) {
			throw new Error("Неверный логин или пароль");
		}

		user.value = {
			id: found.id,
			username: found.username,
			name: found.name,
		};
	}

	function logout() {
		user.value = null;
	}

	return { user, isAuthenticated, login, logout };
});
