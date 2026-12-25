<script setup>
import { useRoute, useRouter } from "vue-router";
import { computed, watch, onBeforeUnmount, onMounted, ref } from "vue";
import { useStudentsStore } from "../stores/students";
import { PASS_GRADE } from "../constants";

const route = useRoute();
const router = useRouter();
const store = useStudentsStore();

const students = computed(() => store.students);
const studentId = computed(() => Number(route.params.id));

const student = computed(
	() => students.value.find((s) => s.id === studentId.value) || null,
);

const currentIndex = computed(() =>
	students.value.findIndex((s) => s.id === studentId.value),
);

const activeTab = ref("info");

onMounted(() => {
	activeTab.value = route.query.tab === "history" ? "history" : "info";
});

watch(activeTab, (tab) => {
	const query = { ...route.query };

	if (tab === "history") {
		query.tab = "history";
	} else {
		delete query.tab;
	}

	router.replace({ query });
});

let redirectTimer = null;

watch(
	[studentId, () => store.loaded, () => store.loading],
	() => {
		clearTimeout(redirectTimer);

		if (store.loaded && !store.loading && !student.value) {
			redirectTimer = setTimeout(() => {
				router.push("/students");
			}, 3000);
		}
	},
	{ immediate: true },
);

onBeforeUnmount(() => {
	clearTimeout(redirectTimer);
});

function goToPrevious() {
	router.push({
		name: "student",
		params: { id: students.value[currentIndex.value - 1].id },
	});
}

function goToNext() {
	router.push({
		name: "student",
		params: { id: students.value[currentIndex.value + 1].id },
	});
}

async function increaseStudentGrade() {
	await store.increaseGrade(studentId.value);
}

function enrollmentLabel(status) {
	return {
		active: "Активен",
		leave: "Академический отпуск",
		expelled: "Отчислен",
	}[status];
}

function enrollmentColor(status) {
	return {
		active: "positive",
		leave: "warning",
		expelled: "negative",
	}[status];
}
</script>

<template>
	<q-page class="q-pa-md">
		<q-btn
			flat
			icon="arrow_back"
			label="Назад к списку"
			class="q-mb-md"
			@click="router.push('/students')"
		/>

		<q-spinner v-if="store.loading" color="primary" size="40px" />

		<div v-else-if="!store.loaded">Данные ещё не загружены.</div>

		<div v-else-if="student">
			<h4 class="q-mt-none">{{ student.name }}</h4>

			<q-tabs
				v-model="activeTab"
				class="text-primary"
				align="left"
				narrow-indicator
			>
				<q-tab name="info" label="Информация" />
				<q-tab name="history" label="История изменений" />
			</q-tabs>

			<q-separator />

			<q-tab-panels v-model="activeTab" animated>
				<q-tab-panel name="info" class="q-px-none">
					<q-chip color="primary" text-color="white">
						Оценка: {{ student.grade }}
					</q-chip>

					<q-chip
						:color="student.grade >= PASS_GRADE ? 'positive' : 'negative'"
						text-color="white"
					>
						{{ student.grade >= PASS_GRADE ? "Сдал" : "Не сдал" }}
					</q-chip>

					<div class="q-mt-md">
						<div class="text-subtitle1">Группа: {{ student.group }}</div>

						<div class="text-subtitle1">
							Дата поступления: {{ student.enrollmentDate }}
						</div>

						<q-badge :color="enrollmentColor(student.status)">
							{{ enrollmentLabel(student.status) }}
						</q-badge>

						<div
							v-if="student.status === 'expelled'"
							class="text-caption text-negative"
						>
							Причина отчисления: {{ student.expelledReason }}
						</div>
					</div>

					<div class="q-mt-md">
						<q-btn
							label="Повысить оценку на 5"
							color="primary"
							unelevated
							no-caps
							:loading="store.saving"
							:disable="store.busy || student.grade >= 100"
							@click="increaseStudentGrade"
						/>
					</div>

					<div class="q-mt-md">
						<q-btn
							label="Предыдущий"
							color="primary"
							:disable="currentIndex <= 0 || store.busy"
							@click="goToPrevious"
						/>

						<q-btn
							label="Следующий"
							color="primary"
							class="q-ml-sm"
							:disable="currentIndex === students.length - 1 || store.busy"
							@click="goToNext"
						/>
					</div>
				</q-tab-panel>

				<q-tab-panel name="history" class="q-px-none">
					<div class="text-subtitle1 q-mb-md">История изменений</div>

					<q-list bordered separator>
						<q-item>
							<q-item-section>
								<q-item-label>Студент добавлен в систему</q-item-label>
								<q-item-label caption>Первоначальная запись</q-item-label>
							</q-item-section>
						</q-item>

						<q-item>
							<q-item-section>
								<q-item-label>Данные студента обновлены</q-item-label>
								<q-item-label caption
									>Изменена информация о студенте</q-item-label
								>
							</q-item-section>
						</q-item>
					</q-list>
				</q-tab-panel>
			</q-tab-panels>
		</div>

		<div v-else>
			<q-banner class="bg-negative text-white">
				Студент с ID {{ studentId }} не найден. Через 3 секунды произойдёт
				переход к списку студентов.
			</q-banner>
		</div>
	</q-page>
</template>
