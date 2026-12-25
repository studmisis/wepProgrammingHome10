<script setup>
import { ref, computed } from "vue";
import { storeToRefs } from "pinia";
import { useStudentsStore } from "../stores/students";
import { useQuasar } from "quasar";
import { PASS_GRADE } from "../constants";
import StudentDialog from "../components/StudentDialog.vue";

const $q = useQuasar();

const store = useStudentsStore();
const { students, average, loading, saving, busy, loaded } = storeToRefs(store);

/* ---------- таблица ---------- */
const columns = [
	{ name: "name", label: "Имя", field: "name", align: "left", sortable: true },
	{
		name: "group",
		label: "Группа",
		field: "group",
		align: "left",
		sortable: true,
	},
	{
		name: "grade",
		label: "Оценка",
		field: "grade",
		align: "center",
		sortable: true,
	},
	{
		name: "status",
		label: "Статус",
		field: (row) => (row.grade >= PASS_GRADE ? "Сдал" : "Не сдал"),
		align: "center",
	},
	{
		name: "enrollmentStatus",
		label: "Статус обучения",
		field: "status",
		align: "center",
	},
	{ name: "actions", label: "Действия", field: "actions", align: "right" },
];

const filter = ref("");
const selected = ref([]);

const pagination = ref({
	sortBy: "name",
	descending: false,
	page: 1,
	rowsPerPage: 5,
});

const filteredStudents = computed(() => {
	const search = filter.value.toLowerCase().trim();

	if (!search) return students.value;

	return students.value.filter((s) =>
		[s.name, s.group, s.grade, s.status, s.expelledReason, s.leaveEndDate].some(
			(value) =>
				String(value ?? "")
					.toLowerCase()
					.includes(search),
		),
	);
});

/* ---------- окно добавления и редактирования ---------- */
const dialogOpen = ref(false);
const editing = ref(null);

function openAdd() {
	editing.value = null;
	dialogOpen.value = true;
}

function openEdit(row) {
	editing.value = row;
	dialogOpen.value = true;
}

async function onSave(data) {
	const ok = editing.value
		? await store.updateStudent(editing.value.id, data)
		: await store.addStudent(data);

	if (!ok) {
		$q.notify({
			type: "negative",
			message: store.error || "Повторите позже",
		});
		return;
	}

	selected.value = [];
	dialogOpen.value = false;

	$q.notify({
		type: "positive",
		message: "Данные сохранены",
	});
}

/* ---------- удаление с подтверждением ---------- */
function confirmDelete(row) {
	confirmIds([row.id]);
}

function confirmDeleteSelected() {
	confirmIds(selected.value.map((s) => s.id));
}

function confirmIds(ids) {
	$q.dialog({
		title: "Удаление",
		message: `Удалить студентов (${ids.length})?`,
		cancel: "Отмена",
		ok: { label: "Удалить", color: "negative" },
		persistent: true,
	}).onOk(async () => {
		const ok = await store.removeStudents(ids);

		if (!ok) {
			$q.notify({
				type: "negative",
				message: store.error || "Не удалось удалить студентов",
			});
			return;
		}

		selected.value = [];

		$q.notify({
			type: "info",
			message: `Удалено: ${ids.length}`,
		});
	});
}

/* ---------- статусы ---------- */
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

/* ---------- выбор студентов на мобильных ---------- */
function isSelected(student) {
	return selected.value.some((s) => s.id === student.id);
}

function toggleSelected(student, checked) {
	if (checked) {
		if (!isSelected(student)) selected.value.push(student);
	} else {
		selected.value = selected.value.filter((s) => s.id !== student.id);
	}
}
</script>

<template>
	<q-page padding>
		<div class="row items-center q-mb-md">
			<div class="text-h5">Студенты</div>
			<q-space />
			<q-badge color="primary" class="q-pa-sm">
				Средний балл: {{ average }}
			</q-badge>
		</div>

		<!-- Панель управления -->
		<div class="row items-center q-mb-md q-gutter-sm">
			<q-btn
				v-if="selected.length"
				color="negative"
				flat
				icon="delete"
				:label="`Удалить (${selected.length})`"
				:disable="busy || !loaded"
				@click="confirmDeleteSelected"
			/>

			<q-space />

			<q-input
				v-model="filter"
				dense
				outlined
				debounce="300"
				placeholder="Поиск"
				class="col-12 col-sm-auto"
			>
				<template #append>
					<q-icon name="search" />
				</template>
			</q-input>

			<q-btn
				color="primary"
				icon="add"
				label="Добавить"
				:disable="busy || !loaded"
				@click="openAdd"
			/>

			<q-btn
				flat
				round
				icon="refresh"
				:disable="busy"
				@click="store.loadStudents()"
			/>
		</div>

		<!-- Таблица для больших экранов -->
		<q-table
			v-if="$q.screen.gt.sm"
			title="Список студентов"
			:rows="filteredStudents"
			:columns="columns"
			row-key="id"
			v-model:pagination="pagination"
			:rows-per-page-options="[5, 10, 20]"
			selection="multiple"
			v-model:selected="selected"
			:loading="loading"
			:no-data-label="loaded ? 'Студентов нет' : 'Данные не загружены'"
			flat
			bordered
		>
			<template #body-cell-grade="props">
				<q-td :props="props">
					<q-badge
						:color="props.row.grade >= PASS_GRADE ? 'positive' : 'negative'"
						:label="props.row.grade"
					/>
				</q-td>
			</template>

			<template #body-cell-enrollmentStatus="props">
				<q-td :props="props">
					<q-badge :color="enrollmentColor(props.row.status)">
						{{ enrollmentLabel(props.row.status) }}
					</q-badge>
				</q-td>
			</template>

			<template #body-cell-actions="props">
				<q-td :props="props">
					<q-btn
						flat
						round
						dense
						icon="visibility"
						aria-label="Подробнее"
						:to="{ name: 'student', params: { id: props.row.id } }"
					/>

					<q-btn
						flat
						round
						dense
						color="primary"
						icon="edit"
						aria-label="Редактировать"
						:disable="busy || !loaded"
						@click="openEdit(props.row)"
					/>

					<q-btn
						flat
						round
						dense
						color="negative"
						icon="delete"
						aria-label="Удалить"
						:disable="busy || !loaded"
						@click="confirmDelete(props.row)"
					/>
				</q-td>
			</template>
		</q-table>

		<!-- Компактный список для телефонов (xs) -->
		<div v-else-if="$q.screen.xs">
			<div v-if="loading" class="flex flex-center q-pa-lg">
				<q-spinner color="primary" size="40px" />
			</div>

			<div v-else-if="!loaded" class="q-pa-md">Данные не загружены</div>

			<div v-else-if="!filteredStudents.length" class="q-pa-md">
				Студентов нет
			</div>

			<q-list v-else bordered separator>
				<q-item v-for="student in filteredStudents" :key="student.id">
					<q-item-section side>
						<q-checkbox
							:model-value="isSelected(student)"
							:disable="busy"
							@update:model-value="toggleSelected(student, $event)"
						/>
					</q-item-section>

					<q-item-section>
						<q-item-label class="text-weight-medium">
							{{ student.name }}
						</q-item-label>

						<q-item-label caption> Группа: {{ student.group }} </q-item-label>

						<q-item-label caption>
							Оценка: {{ student.grade }} ·
							{{ student.grade >= PASS_GRADE ? "Сдал" : "Не сдал" }}
						</q-item-label>

						<q-item-label caption>
							{{ enrollmentLabel(student.status) }}
						</q-item-label>
					</q-item-section>

					<q-item-section side>
						<div class="row items-center no-wrap">
							<q-btn
								flat
								round
								dense
								icon="visibility"
								:to="{ name: 'student', params: { id: student.id } }"
							/>

							<q-btn
								flat
								round
								dense
								color="primary"
								icon="edit"
								:disable="busy"
								@click="openEdit(student)"
							/>

							<q-btn
								flat
								round
								dense
								color="negative"
								icon="delete"
								:disable="busy"
								@click="confirmDelete(student)"
							/>
						</div>
					</q-item-section>
				</q-item>
			</q-list>
		</div>

		<!-- Карточки для планшетов (sm) -->
		<div v-else>
			<div v-if="loading" class="flex flex-center q-pa-lg">
				<q-spinner color="primary" size="40px" />
			</div>

			<div v-else-if="!loaded" class="q-pa-md">Данные не загружены</div>

			<div v-else-if="!filteredStudents.length" class="q-pa-md">
				Студентов нет
			</div>

			<div v-else class="row q-col-gutter-md">
				<div
					v-for="student in filteredStudents"
					:key="student.id"
					class="col-12 col-md-6"
				>
					<q-card flat bordered>
						<q-card-section>
							<div class="row items-center">
								<div class="text-subtitle1 text-weight-medium">
									{{ student.name }}
								</div>
								<q-space />
								<q-checkbox
									:model-value="isSelected(student)"
									:disable="busy"
									@update:model-value="toggleSelected(student, $event)"
								/>
							</div>

							<div class="text-caption text-grey">
								Группа: {{ student.group }}
							</div>

							<div class="q-mt-sm">
								Оценка:
								<q-badge
									:color="student.grade >= PASS_GRADE ? 'positive' : 'negative'"
									:label="student.grade"
								/>
							</div>

							<div class="q-mt-sm">
								Статус:
								{{ student.grade >= PASS_GRADE ? "Сдал" : "Не сдал" }}
							</div>

							<div class="q-mt-sm">
								Статус обучения:
								<q-badge :color="enrollmentColor(student.status)">
									{{ enrollmentLabel(student.status) }}
								</q-badge>
							</div>

							<div v-if="student.status === 'leave'" class="q-mt-sm">
								Окончание отпуска: {{ student.leaveEndDate || "Не указано" }}
							</div>

							<div v-if="student.status === 'expelled'" class="q-mt-sm">
								Причина: {{ student.expelledReason }}
							</div>
						</q-card-section>

						<q-card-actions align="right">
							<q-btn
								flat
								round
								icon="visibility"
								:to="{ name: 'student', params: { id: student.id } }"
							/>

							<q-btn
								flat
								round
								color="primary"
								icon="edit"
								:disable="busy"
								@click="openEdit(student)"
							/>

							<q-btn
								flat
								round
								color="negative"
								icon="delete"
								:disable="busy"
								@click="confirmDelete(student)"
							/>
						</q-card-actions>
					</q-card>
				</div>
			</div>
		</div>

		<StudentDialog
			v-model="dialogOpen"
			:student="editing"
			:saving="saving"
			@save="onSave"
		/>
	</q-page>
</template>
