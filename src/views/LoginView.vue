<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const showPassword = ref(false)

const form = reactive({
  email: '',
  password: '',
})

async function submit() {
  try {
    await auth.login(form)
    router.push(route.query.redirect || { name: 'dashboard' })
  } catch {
    // Auth store already exposes the API error to the UI.
  }
}
</script>

<template>
  <main class="auth-next" dir="rtl">
    <div class="auth-wrap">
      <RouterLink to="/" class="auth-logo">
        <img src="/daryum-logo.png" alt="داريوم" />
      </RouterLink>

      <section class="auth-card">
        <h1>مرحبا بعودتك</h1>
        <p>سجل دخولك لإدارة عقاراتك</p>

        <div v-if="auth.error" class="next-error">
          {{ auth.error }}
        </div>

        <form class="next-form" @submit.prevent="submit">
          <label for="email">
            البريد الإلكتروني
            <div class="input-icon">
              <Mail :size="20" />
              <input
                id="email"
                v-model="form.email"
                dir="ltr"
                type="email"
                placeholder="example@email.com"
                autocomplete="email"
                required
              />
            </div>
          </label>

          <label for="password">
            كلمة المرور
            <div class="input-icon with-toggle">
              <Lock :size="20" />
              <input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                autocomplete="current-password"
                required
              />
              <button
                type="button"
                aria-label="إظهار أو إخفاء كلمة المرور"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="20" />
                <Eye v-else :size="20" />
              </button>
            </div>
          </label>

          <button class="btn submit gradient text-white" type="submit" :disabled="auth.loading">
            <span v-if="auth.loading" class="spinner"></span>
            <span>{{ auth.loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول' }}</span>
            <ArrowRight v-if="!auth.loading" :size="20" />
          </button>
        </form>

        <div class="auth-switch">
          <span>ليس لديك حساب؟</span>
          <RouterLink to="/register">إنشاء حساب جديد</RouterLink>
        </div>
      </section>

      <aside class="help-card">
        <strong>نصيحة</strong>
        <p>بعد تسجيل الدخول، سيتم تحويلك تلقائيا إلى لوحة التحكم.</p>
      </aside>
    </div>
  </main>
</template>
