import { route } from "quasar/wrappers";
import { createRouter, createWebHashHistory } from "vue-router";
import routes from "./routes";
import { useAuthStore } from '../stores/auth'

export default route(function () {
	const Router = createRouter({
		scrollBehavior: () => ({ left: 0, top: 0 }),
		routes,
		history: createWebHashHistory(),
	});

	Router.beforeEach((to, from, next) => {
		const auth = useAuthStore();

		if (to.meta.requiresAuth && !auth.isAuthenticated) {
			next({ name: "login", query: { redirect: to.fullPath } });
		} else {
			next();
		}
	});

	return Router;
});
