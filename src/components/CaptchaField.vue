<template>
  <div class="captcha-group">
    <el-input-otp v-model="input" :length="5" size="large" />
    <button
      type="button"
      class="captcha-art"
      aria-label="刷新验证码"
      title="点击图片刷新验证码"
      @click="refresh"
    >
      <img v-if="image" :src="image" alt="验证码" />
    </button>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { ElMessage } from "element-plus";

const input = defineModel({ type: String, required: true });
const image = ref("");
let answer = "";

async function refresh() {
  input.value = "";
  answer = "";
  image.value = "";
  try {
    const { default: svgCaptcha } = await import("virtual:svg-captcha");
    const { text, data } = svgCaptcha.create({
      size: 5,
      noise: 3,
      color: true,
      background: "#eef2f6",
      ignoreChars: "0oO1ilI",
    });
    answer = text.toUpperCase();
    image.value = "data:image/svg+xml;base64," + btoa(data);
  } catch {
    ElMessage.error("验证码加载失败，请点击刷新");
  }
}

function validate() {
  if (answer && input.value.trim().toUpperCase() === answer) return true;
  ElMessage.error("验证码错误，请重新输入！");
  refresh();
  return false;
}

refresh();
defineExpose({ refresh, validate });
</script>

<style scoped>
.captcha-group {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  align-items: center;
  gap: 10px;
  width: min(100%, 388px);
}

.captcha-group :deep(.el-input-otp) {
  min-width: 0;
  column-gap: min(var(--el-input-otp-gap), 5%);
}

.captcha-group :deep(.el-input-otp__input-field) {
  flex: 1;
  min-width: 0;
  max-width: var(--el-input-otp-field-width);
}

.captcha-art {
  justify-self: end;
  width: 100%;
  max-width: 150px;
  height: 50px;
  padding: 0;
  border: 0;
  border-radius: var(--el-border-radius-base);
  overflow: hidden;
  background: #eef2f6;
  cursor: pointer;
}

.captcha-art:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.captcha-art img {
  display: block;
  width: 100%;
  height: 50px;
  object-fit: contain;
}
</style>
