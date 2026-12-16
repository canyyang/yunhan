import { ref } from 'vue'
import { getAdminDataset } from '@/services'

const STORAGE_KEY = 'yunhan_admin_dataset'

const stage = ref(0)
const updatedAt = ref(0)
const students = ref([])
const teachers = ref([])
const loading = ref(false)
const initialized = ref(false)
let datasetPromise = null

function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      stage: stage.value,
      updatedAt: updatedAt.value,
      students: students.value,
      teachers: teachers.value,
    }))
  } catch {
    // A large dataset must not turn a successful request into a failed refresh.
    sessionStorage.removeItem(STORAGE_KEY)
  }
}

function applyPayload(data) {
  stage.value = data.stage ?? 0
  updatedAt.value = data.updatedAt ?? Date.now()
  students.value = data.students ?? []
  teachers.value = data.teachers ?? []
  initialized.value = true
  persist()
}

export function hydrateAdminDatasetFromStorage() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return false
    applyPayload(JSON.parse(raw))
    return true
  } catch {
    return false
  }
}

export async function fetchAdminDataset(force = false) {
  if (!force && initialized.value) {
    return { stage: stage.value, students: students.value, teachers: teachers.value }
  }
  if (!force && hydrateAdminDatasetFromStorage()) {
    return { stage: stage.value, students: students.value, teachers: teachers.value }
  }
  if (datasetPromise) return datasetPromise

  loading.value = true
  datasetPromise = getAdminDataset()
    .then((data) => {
      applyPayload(data)
      return data
    })
    .finally(() => {
      datasetPromise = null
      loading.value = false
    })
  return datasetPromise
}

export async function ensureAdminDataset() {
  if (initialized.value) return
  if (hydrateAdminDatasetFromStorage()) return
  await fetchAdminDataset(true)
}

export function getStudentById(id) {
  return students.value.find((item) => String(item.id) === String(id))
}

export function getTeacherById(id) {
  return teachers.value.find((item) => String(item.id) === String(id))
}

function upsertById(collection, item) {
  if (!item?.id) return
  const index = collection.value.findIndex((entry) => String(entry.id) === String(item.id))
  if (index === -1) collection.value.push(item)
  else collection.value[index] = item
  updatedAt.value = Date.now()
  persist()
}

export function upsertStudent(item) {
  upsertById(students, item)
}

export function upsertTeacher(item) {
  upsertById(teachers, item)
}

function removeById(collection, id) {
  const index = collection.value.findIndex((entry) => String(entry.id) === String(id))
  if (index !== -1) collection.value.splice(index, 1)
  updatedAt.value = Date.now()
  persist()
}

export function removeStudent(id) {
  removeById(students, id)
}

export function removeTeacher(id) {
  removeById(teachers, id)
}

export function useAdminDataset() {
  return {
    stage,
    updatedAt,
    students,
    teachers,
    loading,
    initialized,
    fetchDataset: fetchAdminDataset,
    ensureDataset: ensureAdminDataset,
    hydrateFromStorage: hydrateAdminDatasetFromStorage,
    getStudentById,
    getTeacherById,
    upsertStudent,
    upsertTeacher,
    removeStudent,
    removeTeacher,
  }
}
