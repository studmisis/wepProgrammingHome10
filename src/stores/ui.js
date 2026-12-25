import { defineStore } from "pinia";
import { useLocalStorage } from "@vueuse/core";
import { Dark } from "quasar";

export const useUiStore = defineStore("ui", () => {
	const darkMode = useLocalStorage("dark-mode", "auto");

	function applyDarkMode() {
		if (darkMode.value === "auto") {
			Dark.set("auto");
		} else {
			Dark.set(darkMode.value === "dark");
		}
	}

	function toggleDarkMode() {
		const modes = ["auto", "dark", "light"];
		const currentIndex = modes.indexOf(darkMode.value);

		darkMode.value = modes[(currentIndex + 1) % modes.length];

		applyDarkMode();
	}

	return {
		darkMode,
		applyDarkMode,
		toggleDarkMode,
	};
});
