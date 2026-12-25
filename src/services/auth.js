import axios from "axios";

const api = axios.create({
	baseURL: "http://localhost:3000",
	timeout: 5000,
});

export async function findUser(username, password) {
	const { data } = await api.get("/users", {
		params: { username, password },
	});

	return data[0] ?? null;
}
