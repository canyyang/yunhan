import { ref } from 'vue'
import { SUBJECTS } from '@/constants'
import { getAdminSummary } from '@/services'

export { getStudentStatus } from '@/composables/studentStatus'

const loading = ref(false)
const stats = ref({
  stage: 0,
  total: 0,
  waitingHouse: 0,
  waitingTeacher: 0,
  assigned: 0,
  public: 0,
  gradeCounts: {
    小学: 0,
    初中: 0,
    高中: 0,
    其他: 0,
  },
  subjectCounts: Object.fromEntries(SUBJECTS.map((subject) => [subject, 0])),
})

export function useStudentStats() {
  const refresh = async () => {
    if (loading.value) return stats.value
    loading.value = true
    try {
      stats.value = await getAdminSummary()
      return stats.value
    } finally {
      loading.value = false
    }
  }

  return {
    loading,
    stats,
    refresh,
  }
}
