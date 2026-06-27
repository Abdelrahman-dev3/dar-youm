<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const showPassword = ref(false)
const success = ref(false)
const localError = ref('')

const form = reactive({
  full_name: '',
  email: '',
  password: '',
  password_confirmation: '',
  role: 'property_manager',
  language_preference: 'ar',
})

async function submit() {
  localError.value = ''

  if (form.password !== form.password_confirmation) {
    localError.value = 'كلمات المرور غير متطابقة'
    return
  }

  try {
    await auth.register(form)
    success.value = true
    window.setTimeout(() => router.push({ name: 'dashboard' }), 1500)
  } catch {
    // Auth store already exposes the API error to the UI.
  }
}
</script>

<template>
  <main class="auth-next" :class="{ 'success-bg': success }" dir="rtl">
    <div v-if="success" class="success-state">
      <div class="success-icon">✓</div>
      <h1>مرحبا بك في داريوم!</h1>
      <p>تم إنشاء حسابك وتسجيل دخولك بنجاح</p>
      <p class="success-subtitle">سيتم تحويلك إلى لوحة التحكم...</p>
      <div class="success-loading">
        <span class="spinner dark"></span>
        جاري التحويل...
      </div>
    </div>

    <div v-else class="auth-wrap">
      <RouterLink to="/" class="auth-logo">
        <img src="/daryum-logo.png" alt="داريوم" />
      </RouterLink>

      <section class="auth-card">
        <h1>إنشاء حساب جديد</h1>
        <p>انضم لآلاف مدراء العقارات</p>

        <div v-if="localError || auth.error" class="next-error">
          {{ localError || auth.error }}
        </div>

        <form class="next-form" @submit.prevent="submit">
          <label for="name">
            الاسم الكامل
            <div class="input-icon">
              <User :size="20" />
              <input id="name" v-model="form.full_name" placeholder="أحمد محمد" autocomplete="name" required />
            </div>
          </label>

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
                autocomplete="new-password"
                minlength="8"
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
            <small>8 أحرف على الأقل</small>
          </label>

          <label for="confirmPassword">
            تأكيد كلمة المرور
            <div class="input-icon">
              <Lock :size="20" />
              <input
                id="confirmPassword"
                v-model="form.password_confirmation"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                autocomplete="new-password"
                minlength="8"
                required
              />
            </div>
          </label>

          <button class="btn submit gradient text-white" type="submit" :disabled="auth.loading">
            <span v-if="auth.loading" class="spinner"></span>
            <span>{{ auth.loading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب' }}</span>
            <ArrowRight v-if="!auth.loading" :size="20" />
          </button>
        </form>

        <div class="auth-switch">
          <span>لديك حساب؟</span>
          <RouterLink to="/login">تسجيل الدخول</RouterLink>
        </div>
      </section>

      <aside class="help-card">
        <strong>ما بعد التسجيل</strong>
        <p>بعد إنشاء الحساب، سيتم تسجيل دخولك تلقائيا وتحويلك إلى لوحة التحكم.</p>
      </aside>
    </div>
  </main>
</template>
