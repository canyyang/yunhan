<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElDialog,
  ElDrawer,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElPagination,
  ElProgress,
  ElSelect,
  ElSkeleton,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus'
import { chargeStudent, deleteTeacher, getTeacherCandidates, getTeacherList } from '@/services'
import { charge } from '@/utils'
import { calculateMatchScore } from '@/composables/useMatchScore'
import {
  formatTeacherForDrawer,
} from '@/utils/adminList'
import { AREAS, SUBJECTS, TEACH_GRADES } from '@/constants'
import MatchScoreTag from '@/components/ui/MatchScoreTag.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import '@/styles/search-form.css'

const props = defineProps({
  student: {
    type: [String, Number],
    default: '',
  },
  studentDetail: {
    type: Object,
    default: null,
  },
  edit: {
    type: Boolean,
    default: false,
  },
})
const emit = defineEmits(['chargeChange'])

const defaultFormInline = {
  id: undefined,
  name: '',
  sex: '',
  subject: [],
  grade: [],
  area: [],
}

const formInline = reactive({ ...defaultFormInline })
const teacherDetail = reactive({})
const drawerVisible = ref(false)
const dialogConfirmVisible = ref(false)
const selectId = ref(0)
const selectName = ref('')
const pageNum = ref(1)
const pageSize = 10
const isMobile = ref(false)
const loadError = ref(false)
const loading = ref(false)
const teachers = ref([])
const total = ref(0)
const tableData = teachers
let loadSequence = 0

const detailMatch = computed(() => calculateMatchScore(props.studentDetail, teacherDetail))

function getDetail(id) {
  const data = teachers.value.find((item) => String(item.id) === String(id))
  if (!data) {
    ElMessage({ message: '未找到该教员', type: 'warning' })
    return
  }
  Object.assign(teacherDetail, formatTeacherForDrawer(data))
}

const search = async () => {
  pageNum.value = 1
  await loadTeachers()
}

const resetFilter = async () => {
  Object.assign(formInline, {
    ...defaultFormInline,
    subject: [],
    grade: [],
    area: [],
  })
  pageNum.value = 1
  await loadTeachers()
}

const openDetail = (id, name) => {
  selectId.value = id
  selectName.value = name
  drawerVisible.value = true
  getDetail(id)
}

const closeDrawer = () => {
  drawerVisible.value = false
  dialogConfirmVisible.value = false
  selectId.value = 0
  selectName.value = ''
}

const chargeTeacher = async () => {
  const successFn = async (result) => {
    closeDrawer()
    const index = teachers.value.findIndex((item) => String(item.id) === String(result.teacher.id))
    if (index !== -1) {
      teachers.value[index] = {
        ...result.teacher,
        match: props.studentDetail ? calculateMatchScore(props.studentDetail, result.teacher) : null,
      }
    }
    emit('chargeChange', result)
  }
  await charge('分配中', { id: selectId.value, name: selectName.value, student: props.student }, chargeStudent, '分配成功', successFn)
}

const deleteSelectTeacher = async () => {
  const successFn = async (result) => {
    closeDrawer()
    const index = teachers.value.findIndex((item) => String(item.id) === String(result.id))
    if (index !== -1) teachers.value.splice(index, 1)
    total.value = Math.max(0, total.value - 1)
  }
  await charge('删除中', { id: selectId.value }, deleteTeacher, '删除成功', successFn)
}

const updateIsMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

const loadTeachers = async () => {
  const sequence = ++loadSequence
  loadError.value = false
  loading.value = true
  try {
    const data = props.studentDetail
      ? await getTeacherCandidates({ ...formInline }, pageNum.value, pageSize, props.student)
      : await getTeacherList({ ...formInline }, pageNum.value, pageSize)
    if (sequence !== loadSequence) return
    teachers.value = data.list
    total.value = data.total
  } catch (err) {
    if (sequence !== loadSequence) return
    loadError.value = true
    ElMessage({ message: '加载失败，请稍后重试', type: 'error' })
  } finally {
    if (sequence === loadSequence) loading.value = false
  }
}

onMounted(async () => {
  updateIsMobile()
  window.addEventListener('resize', updateIsMobile)
  await loadTeachers()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateIsMobile)
})
</script>

<template>
  <div class="teachers-panel">
    <div class="filter-toolbar">
      <div>
        <h2>筛选教员</h2>
        <p>按能力与授课范围查找合适教员</p>
      </div>
      <span class="filter-result">{{ total }} 位教员</span>
    </div>
    <el-form :inline="true" :model="formInline" class="search-form">
      <el-form-item label="编号:" class="search-form-item">
        <el-input v-model="formInline.id" placeholder="教员编号" />
      </el-form-item>
      <el-form-item label="姓名:" class="search-form-item">
        <el-input v-model="formInline.name" placeholder="教员姓名" />
      </el-form-item>
      <el-form-item label="性别:" class="search-form-item">
        <el-select v-model="formInline.sex" placeholder="教员性别" clearable>
          <el-option v-for="item in ['男', '女']" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="科目:" class="search-form-item">
        <el-select v-model="formInline.subject" multiple collapse-tags placeholder="授课科目">
          <el-option v-for="item in SUBJECTS" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="年级:" class="search-form-item">
        <el-select v-model="formInline.grade" multiple collapse-tags placeholder="授课年级">
          <el-option v-for="item in TEACH_GRADES" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="地区:" class="search-form-item">
        <el-select v-model="formInline.area" multiple collapse-tags placeholder="授课地区">
          <el-option v-for="item in AREAS" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item class="search-form-button">
        <el-button type="primary" @click="search()">筛选</el-button>
        <el-button @click="resetFilter()">重置</el-button>
      </el-form-item>
    </el-form>

    <div class="table-wrapper">
      <el-skeleton v-if="loading && tableData.length === 0" class="list-skeleton" :rows="7" animated />
      <EmptyState
        v-else-if="loadError"
        description="教员数据加载失败，请检查网络后重试"
        action-text="重新加载"
        @action="loadTeachers"
      />
      <EmptyState
        v-else-if="tableData.length === 0"
        description="没有符合当前条件的教员"
        action-text="重置筛选"
        @action="resetFilter"
      />
      <el-table v-else :data="tableData">
        <el-table-column prop="id" label="编号" width="70" />
        <el-table-column v-if="props.studentDetail" label="匹配" width="120">
          <template #default="{ row }">
            <MatchScoreTag :score="row.match.score" />
          </template>
        </el-table-column>
        <el-table-column label="学生" width="80">
          <template #default="{ row }">
            <el-progress :percentage="Math.min(100, (row.student?.length || 0) * 20)" :show-text="false" />
            <small>{{ row.student?.length || 0 }} 人</small>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="姓名" width="90" />
        <el-table-column prop="sex" label="性别" width="70" />
        <el-table-column prop="address" label="地址" min-width="160" show-overflow-tooltip class-name="yh-cell-ellipsis" label-class-name="yh-cell-ellipsis" />
        <el-table-column fixed="right" label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row.id, row.name)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div v-if="total > 0 && !loadError" class="pager-wrap">
      <el-pagination
        class="pager"
        :page-size="pageSize"
        :pager-count="5"
        layout="prev, pager, next"
        :total="total"
        v-model:current-page="pageNum"
        @current-change="loadTeachers"
      />
    </div>

    <el-drawer v-model="drawerVisible" :title="teacherDetail.name || '教员详情'" :size="isMobile ? '100%' : '520px'">
      <div class="drawer-body">
        <div v-if="props.studentDetail" class="match-box">
          <MatchScoreTag :score="detailMatch.score" />
          <div class="reason-list">
            <el-tag v-for="reason in detailMatch.reasons" :key="reason" effect="plain">{{ reason }}</el-tag>
          </div>
        </div>

        <el-descriptions :column="1" label-width="100px" border>
          <el-descriptions-item label="编号">{{ teacherDetail.id }}</el-descriptions-item>
          <el-descriptions-item label="性别">{{ teacherDetail.sex }}</el-descriptions-item>
          <el-descriptions-item label="学生数">{{ teacherDetail.student?.length || 0 }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.studentText" label="学生详情">
            {{ teacherDetail.studentText }}
          </el-descriptions-item>
          <el-descriptions-item label="教学科目">{{ teacherDetail.subjectText }}</el-descriptions-item>
          <el-descriptions-item label="授课年级">{{ teacherDetail.gradeText }}</el-descriptions-item>
          <el-descriptions-item label="地区">{{ teacherDetail.areaText }}</el-descriptions-item>
          <el-descriptions-item label="住址">{{ teacherDetail.address }}</el-descriptions-item>
          <el-descriptions-item label="毕业学校">{{ teacherDetail.school }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.university" label="大学">{{ teacherDetail.university }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.phone" label="号码">{{ teacherDetail.phone }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.wechat" label="微信">{{ teacherDetail.wechat }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.qq" label="QQ">{{ teacherDetail.qq }}</el-descriptions-item>
          <el-descriptions-item v-if="teacherDetail.remark" label="备注">{{ teacherDetail.remark }}</el-descriptions-item>
        </el-descriptions>
      </div>

      <template #footer>
        <el-button @click="closeDrawer()">取消</el-button>
        <el-button v-if="props.edit" type="primary" @click="dialogConfirmVisible = true">分配</el-button>
        <el-button v-else type="danger" @click="dialogConfirmVisible = true">删除</el-button>
      </template>
    </el-drawer>

    <el-dialog v-model="dialogConfirmVisible" top="30vh" width="380">
      <span>{{ props.edit ? '确认分配该教员？' : `确认删除该教员？当前关联 ${teacherDetail.student?.length || 0} 位学员。` }}</span>
      <template #footer>
        <el-button @click="dialogConfirmVisible = false">取消</el-button>
        <el-button v-if="props.edit" type="primary" @click="chargeTeacher()">确认</el-button>
        <el-button v-else type="danger" @click="deleteSelectTeacher()">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.teachers-panel {
  min-width: 0;
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

.drawer-body {
  display: grid;
  gap: 16px;
}

.match-box {
  padding: 14px;
  border-radius: 16px;
  background: #f8fafc;
}

.reason-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

@media (max-width: 768px) {
  .table-wrapper {
    margin-left: -4px;
    margin-right: -4px;
  }

  :deep(.el-table) {
    font-size: 13px;
  }

  :deep(.el-table .cell) {
    padding: 0 8px;
  }

  .drawer-body {
    padding-bottom: 12px;
  }

  :deep(.el-drawer__body) {
    padding: 14px;
  }

  :deep(.el-drawer__footer) {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    padding: 12px 14px;
  }

  :deep(.el-drawer__footer .el-button) {
    width: 100%;
    margin-left: 0;
  }

  :deep(.el-dialog) {
    width: calc(100% - 28px) !important;
  }

  :deep(.el-descriptions__label),
  :deep(.el-descriptions__content) {
    padding: 10px 8px !important;
    word-break: break-word;
  }
}
</style>
