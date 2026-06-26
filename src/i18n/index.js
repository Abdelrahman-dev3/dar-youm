import { createI18n } from 'vue-i18n'

export default createI18n({
  legacy: false,
  locale: 'ar',
  fallbackLocale: 'en',
  messages: {
    ar: {
      appName: 'داريوم',
      dashboard: 'لوحة التشغيل',
    },
    en: {
      appName: 'Daryum',
      dashboard: 'Operations dashboard',
    },
  },
})
