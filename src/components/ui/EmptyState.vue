<script setup>
import { ElButton, ElEmpty } from 'element-plus'

defineProps({
  description: {
    type: String,
    default: '暂无数据',
  },
  actionText: {
    type: String,
    default: '',
  },
})

defineEmits(['action'])
</script>

<template>
  <div class="empty-state">
    <el-empty :description="description" :image-size="84">
      <el-button v-if="actionText" type="primary" plain @click="$emit('action')">
        {{ actionText }}
      </el-button>
    </el-empty>
  </div>
</template>

<style scoped>
.empty-state {
  display: grid;
  min-height: 280px;
  place-items: center;
  border: 1px dashed rgba(148, 163, 184, 0.24);
  border-radius: 12px;
  background: linear-gradient(180deg, #fbfcfe 0%, #f8fafc 100%);
}

.empty-state :deep(.el-empty__description p) {
  color: #7c8798;
  font-size: 13px;
}
</style>
