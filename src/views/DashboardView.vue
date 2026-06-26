<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ClipboardCheck,
  DollarSign,
  Globe,
  Headphones,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  TrendingUp,
  User,
  Users,
  Wrench,
} from 'lucide-vue-next'
import http from '@/api/http'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const loading = ref(true)
const saving = ref('')
const error = ref('')
const activeTab = ref('overview')
const editingPropertyId = ref('')
const editingUnitId = ref('')
const deletingResource = ref('')

const resources = reactive({
  properties: [],
  units: [],
  reservations: [],
  messages: [],
  housekeeping: [],
  maintenance: [],
})

const dashboardStats = reactive({
  kpis: {
    total_revenue: 0,
    occupancy_rate: 0,
    average_daily_rate: 0,
    revpar: 0,
    properties_count: 0,
    units_count: 0,
    reservations_count: 0,
    messages_count: 0,
  },
  unit_statuses: {
    available: 0,
    occupied: 0,
    cleaning: 0,
    maintenance: 0,
    blocked: 0,
  },
  monthly_revenue: [],
  booking_sources: [],
  recent_reservations: [],
  today_operations: {
    housekeeping: [],
    maintenance: [],
  },
  finance: {
    paid_revenue: 0,
    unpaid_revenue: 0,
    service_fees: 0,
    vat_amount: 0,
    cleaning_fees: 0,
  },
  owners: [],
})

const propertyForm = reactive({
  name: '',
  name_ar: '',
  address: '',
  city: 'Riyadh',
  property_type: 'apartment',
  total_units: 1,
  status: 'active',
})

const unitForm = reactive({
  property_id: '',
  unit_number: '',
  unit_name: '',
  unit_type: 'studio',
  base_price: 250,
  status: 'available',
})

const reservationForm = reactive({
  unit_id: '',
  guest_name: '',
  guest_email: '',
  guest_phone: '',
  check_in_date: '',
  check_out_date: '',
  price_per_night: 250,
  status: 'confirmed',
  payment_status: 'unpaid',
})

const messageForm = reactive({
  guest_name: '',
  guest_email: '',
  channel: 'direct',
  direction: 'incoming',
  message_content: '',
  requires_action: true,
})

const housekeepingForm = reactive({
  unit_id: '',
  task_type: 'checkout_cleaning',
  priority: 'medium',
  status: 'pending',
  scheduled_date: '',
  notes: '',
})

const maintenanceForm = reactive({
  unit_id: '',
  title: '',
  description: '',
  category: 'other',
  priority: 'medium',
  status: 'open',
})

const menuItems = [
  { id: 'overview', icon: LayoutDashboard, label: 'لوحة التحكم', view: 'canViewDashboard' },
  { id: 'properties', icon: Building2, label: 'العقارات', view: 'canViewProperties', manage: 'canManageProperties' },
  { id: 'units', icon: Home, label: 'الوحدات', view: 'canViewUnits', manage: 'canManageUnits' },
  { id: 'calendar', icon: Calendar, label: 'التقويم', view: 'canViewCalendar' },
  { id: 'reservations', icon: BookOpen, label: 'الحجوزات', view: 'canViewReservations', manage: 'canManageReservations' },
  { id: 'channels', icon: Globe, label: 'القنوات', view: 'canViewProperties' },
  { id: 'messages', icon: MessageSquare, label: 'الرسائل', view: 'canViewMessages', manage: 'canManageMessages', badge: '12' },
  { id: 'housekeeping', icon: ClipboardCheck, label: 'التنظيف', viewAny: ['canViewHousekeeping', 'canViewOwnTasks'], manage: 'canManageHousekeeping' },
  { id: 'maintenance', icon: Wrench, label: 'الصيانة', viewAny: ['canViewMaintenance', 'canViewOwnTickets'], manage: 'canManageMaintenance' },
  { id: 'owners', icon: Users, label: 'الملاك', view: 'canViewOwners', manage: 'canManageOwners' },
  { id: 'finance', icon: DollarSign, label: 'المالية', view: 'canViewFinance', manage: 'canManageFinance' },
  { id: 'reports', icon: BarChart3, label: 'التقارير', view: 'canViewReports' },
  { id: 'profile', icon: User, label: 'الملف الشخصي', always: true },
  { id: 'settings', icon: Settings, label: 'الإعدادات', view: 'canManageSettings' },
  { id: 'support', icon: Headphones, label: 'الدعم الفني', always: true },
]

const roleLabels = {
  admin: 'مدير المنصة',
  property_manager: 'مدير العقارات',
  owner: 'مالك',
  accountant: 'محاسب',
  housekeeping_supervisor: 'مشرف النظافة',
  cleaner: 'عامل نظافة',
  maintenance_staff: 'فني صيانة',
}

const permissions = computed(() => auth.user?.permissions || {})
const roleLabel = computed(() => roleLabels[auth.user?.role] || 'مستخدم المنصة')

function can(permission) {
  return !permission || permissions.value[permission] === true
}

function canAny(items = []) {
  return items.some((permission) => can(permission))
}

function canViewItem(item) {
  return item.always || can(item.view) || canAny(item.viewAny)
}

const visibleMenuItems = computed(() => menuItems.filter(canViewItem))
const currentItem = computed(() => visibleMenuItems.value.find((item) => item.id === activeTab.value) || visibleMenuItems.value[0])
const pageTitle = computed(() => currentItem.value?.label || 'لوحة التحكم')
const canManageActive = computed(() => Boolean(currentItem.value?.manage && can(currentItem.value.manage)))
const maxMonthlyRevenue = computed(() => Math.max(...dashboardStats.monthly_revenue.map((item) => Number(item.total || 0)), 1))

function formatMoney(value) {
  return `ر.س ${Number(value || 0).toLocaleString('en-US')}`
}

function barHeight(value) {
  return `${Math.max(6, Math.round((Number(value || 0) / maxMonthlyRevenue.value) * 100))}%`
}

const kpis = computed(() => [
  {
    label: 'إجمالي الإيرادات',
    value: formatMoney(dashboardStats.kpis.total_revenue),
    change: `${dashboardStats.kpis.reservations_count} حجز`,
    icon: DollarSign,
    color: 'primary',
  },
  {
    label: 'معدل الإشغال',
    value: `${dashboardStats.kpis.occupancy_rate}%`,
    change: `${dashboardStats.kpis.units_count} وحدة`,
    icon: TrendingUp,
    color: 'blue',
  },
  {
    label: 'متوسط السعر (ADR)',
    value: formatMoney(dashboardStats.kpis.average_daily_rate),
    change: `${dashboardStats.kpis.properties_count} عقار`,
    icon: Home,
    color: 'green',
  },
  {
    label: 'الإيراد لكل وحدة (RevPAR)',
    value: formatMoney(dashboardStats.kpis.revpar),
    change: `${dashboardStats.kpis.messages_count} رسالة`,
    icon: Users,
    color: 'amber',
  },
])

const endpointAccess = [
  { key: 'properties', endpoint: '/properties', allowed: () => can('canViewProperties') },
  { key: 'units', endpoint: '/units', allowed: () => can('canViewUnits') },
  { key: 'reservations', endpoint: '/reservations', allowed: () => can('canViewReservations') },
  { key: 'messages', endpoint: '/messages', allowed: () => can('canViewMessages') },
  { key: 'housekeeping', endpoint: '/housekeeping-tasks', allowed: () => can('canViewHousekeeping') || can('canViewOwnTasks') },
  { key: 'maintenance', endpoint: '/maintenance-tickets', allowed: () => can('canViewMaintenance') || can('canViewOwnTickets') },
]

function list(payload) {
  return payload?.data?.data || payload?.data || []
}

function fallbackTab() {
  return visibleMenuItems.value[0]?.id || 'profile'
}

function syncTabFromRoute() {
  const section = route.params.section
  const target = typeof section === 'string' ? section : 'overview'
  activeTab.value = visibleMenuItems.value.some((item) => item.id === target) ? target : fallbackTab()
}

async function loadAll() {
  loading.value = true
  error.value = ''

  try {
    if (visibleMenuItems.value.length) {
      const dashboard = await http.get('/dashboard')
      Object.assign(dashboardStats.kpis, dashboard.data.data.kpis || {})
      Object.assign(dashboardStats.unit_statuses, dashboard.data.data.unit_statuses || {})
      Object.assign(dashboardStats.finance, dashboard.data.data.finance || {})
      dashboardStats.monthly_revenue = dashboard.data.data.monthly_revenue || []
      dashboardStats.booking_sources = dashboard.data.data.booking_sources || []
      dashboardStats.recent_reservations = dashboard.data.data.recent_reservations || []
      dashboardStats.today_operations = dashboard.data.data.today_operations || { housekeeping: [], maintenance: [] }
      dashboardStats.owners = dashboard.data.data.owners || []
    }

    const requests = endpointAccess.filter((item) => item.allowed())
    endpointAccess.forEach((item) => {
      if (!item.allowed()) resources[item.key] = []
    })

    const responses = await Promise.all(requests.map((item) => http.get(item.endpoint)))
    requests.forEach((item, index) => {
      resources[item.key] = list(responses[index].data)
    })

    if (!unitForm.property_id && resources.properties[0]) unitForm.property_id = resources.properties[0].id
    if (!reservationForm.unit_id && resources.units[0]) reservationForm.unit_id = resources.units[0].id
    if (!housekeepingForm.unit_id && resources.units[0]) housekeepingForm.unit_id = resources.units[0].id
    if (!maintenanceForm.unit_id && resources.units[0]) maintenanceForm.unit_id = resources.units[0].id
  } catch (err) {
    error.value = err.response?.data?.message || 'تعذر تحميل بيانات لوحة التشغيل'
  } finally {
    loading.value = false
  }
}

async function createResource(name, endpoint, form, reset, permission) {
  if (!can(permission)) {
    error.value = 'لا تملك صلاحية تنفيذ هذه العملية'
    return
  }

  saving.value = name
  error.value = ''

  try {
    await http.post(endpoint, form)
    reset()
    await loadAll()
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر حفظ ${name}`
  } finally {
    saving.value = ''
  }
}

async function updateResource(name, endpoint, payload, reset, permission) {
  if (!can(permission)) {
    error.value = 'لا تملك صلاحية تنفيذ هذه العملية'
    return
  }

  saving.value = name
  error.value = ''

  try {
    await http.put(endpoint, payload)
    reset()
    await loadAll()
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر تحديث ${name}`
  } finally {
    saving.value = ''
  }
}

async function deleteResource(name, endpoint, permission) {
  if (!can(permission)) {
    error.value = 'لا تملك صلاحية تنفيذ هذه العملية'
    return
  }

  if (!window.confirm(`هل تريد حذف ${name}؟`)) return

  deletingResource.value = endpoint
  error.value = ''

  try {
    await http.delete(endpoint)
    await loadAll()
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر حذف ${name}`
  } finally {
    deletingResource.value = ''
  }
}

async function logout() {
  await auth.logout()
  router.push({ name: 'home' })
}

function goToTab(id) {
  if (!visibleMenuItems.value.some((item) => item.id === id)) return
  activeTab.value = id
  router.push(id === 'overview' ? { name: 'dashboard' } : { name: 'dashboard-section', params: { section: id } })
}

function resetProperty() {
  editingPropertyId.value = ''
  Object.assign(propertyForm, { name: '', name_ar: '', address: '', city: 'Riyadh', property_type: 'apartment', total_units: 1, status: 'active' })
}

function resetUnit() {
  editingUnitId.value = ''
  Object.assign(unitForm, {
    property_id: resources.properties[0]?.id || '',
    unit_number: '',
    unit_name: '',
    unit_type: 'studio',
    base_price: 250,
    status: 'available',
  })
}

function propertyPayload() {
  return {
    name: propertyForm.name,
    name_ar: propertyForm.name_ar || null,
    address: propertyForm.address,
    city: propertyForm.city,
    property_type: propertyForm.property_type,
    total_units: Number(propertyForm.total_units || 0),
    status: propertyForm.status,
  }
}

function unitPayload() {
  return {
    property_id: unitForm.property_id,
    unit_number: unitForm.unit_number,
    unit_name: unitForm.unit_name || null,
    unit_type: unitForm.unit_type,
    base_price: Number(unitForm.base_price || 0),
    status: unitForm.status,
  }
}

function saveProperty() {
  if (editingPropertyId.value) {
    return updateResource('العقار', `/properties/${editingPropertyId.value}`, propertyPayload(), resetProperty, 'canManageProperties')
  }

  return createResource('العقار', '/properties', propertyPayload(), resetProperty, 'canManageProperties')
}

function saveUnit() {
  if (editingUnitId.value) {
    return updateResource('الوحدة', `/units/${editingUnitId.value}`, unitPayload(), resetUnit, 'canManageUnits')
  }

  return createResource('الوحدة', '/units', unitPayload(), resetUnit, 'canManageUnits')
}

function editProperty(property) {
  editingPropertyId.value = property.id
  Object.assign(propertyForm, {
    name: property.name || '',
    name_ar: property.name_ar || '',
    address: property.address || '',
    city: property.city || 'Riyadh',
    property_type: property.property_type || 'apartment',
    total_units: property.total_units ?? 0,
    status: property.status || 'active',
  })
}

function editUnit(unit) {
  editingUnitId.value = unit.id
  Object.assign(unitForm, {
    property_id: unit.property_id || resources.properties[0]?.id || '',
    unit_number: unit.unit_number || '',
    unit_name: unit.unit_name || '',
    unit_type: unit.unit_type || 'studio',
    base_price: Number(unit.base_price || 0),
    status: unit.status || 'available',
  })
}

function resetReservation() {
  Object.assign(reservationForm, {
    unit_id: resources.units[0]?.id || '',
    guest_name: '',
    guest_email: '',
    guest_phone: '',
    check_in_date: '',
    check_out_date: '',
    price_per_night: 250,
    status: 'confirmed',
    payment_status: 'unpaid',
  })
}

function resetMessage() {
  Object.assign(messageForm, { guest_name: '', guest_email: '', channel: 'direct', direction: 'incoming', message_content: '', requires_action: true })
}

function resetHousekeeping() {
  Object.assign(housekeepingForm, {
    unit_id: resources.units[0]?.id || '',
    task_type: 'checkout_cleaning',
    priority: 'medium',
    status: 'pending',
    scheduled_date: '',
    notes: '',
  })
}

function resetMaintenance() {
  Object.assign(maintenanceForm, { unit_id: resources.units[0]?.id || '', title: '', description: '', category: 'other', priority: 'medium', status: 'open' })
}

watch(() => route.params.section, syncTabFromRoute)
watch(visibleMenuItems, syncTabFromRoute)

onMounted(async () => {
  if (!auth.user) {
    await auth.fetchMe()
  }
  syncTabFromRoute()
  await loadAll()
})
</script>

<template>
  <main class="app-shell" dir="rtl">
    <aside class="next-sidebar glass">
      <RouterLink to="/" class="sidebar-logo">
        <img src="/daryum-logo.png" alt="داريوم" />
      </RouterLink>

      <nav class="sidebar-nav">
        <button
          v-for="item in visibleMenuItems"
          :key="item.id"
          class="sidebar-link"
          :class="{ active: activeTab === item.id }"
          type="button"
          @click="goToTab(item.id)"
        >
          <component :is="item.icon" :size="20" />
          <span>{{ item.label }}</span>
          <b v-if="item.badge">{{ item.badge }}</b>
        </button>
      </nav>

      <button class="profile-card glass-dark" type="button">
        <div class="profile-avatar gradient">{{ (auth.user?.full_name || 'أ').charAt(0) }}</div>
        <div>
          <strong>{{ auth.user?.full_name || 'أحمد الشمري' }}</strong>
          <span>{{ roleLabel }}</span>
        </div>
      </button>
    </aside>

    <section class="next-main">
      <header class="next-header glass">
        <div class="search-box">
          <Search :size="20" />
          <input placeholder="بحث في العقارات، الحجوزات، الضيوف..." />
        </div>
        <div class="header-actions">
          <button class="icon-button" type="button"><Bell :size="20" /><i></i></button>
          <button class="user-menu" type="button">
            <div>
              <strong>{{ auth.user?.full_name || 'أحمد الشمري' }}</strong>
              <span>{{ auth.user?.company_name || roleLabel }}</span>
            </div>
            <div class="profile-avatar gradient">{{ (auth.user?.full_name || 'أ').charAt(0) }}</div>
          </button>
          <button class="icon-button danger" type="button" @click="logout"><LogOut :size="20" /></button>
        </div>
      </header>

      <section class="dashboard-content">
        <div class="page-heading">
          <h1>{{ pageTitle }}</h1>
          <p>نظرة تشغيلية حسب صلاحيات حسابك داخل المنصة.</p>
        </div>

        <p v-if="error" class="next-error">{{ error }}</p>
        <div v-if="loading" class="glass loading-panel">جاري تحميل البيانات...</div>

        <template v-else>
          <section v-if="activeTab === 'overview'" class="space-stack">
            <div class="kpi-grid">
              <article v-for="kpi in kpis" :key="kpi.label" class="kpi-card glass">
                <div class="kpi-top">
                  <div class="kpi-icon" :class="kpi.color"><component :is="kpi.icon" :size="24" /></div>
                  <span>{{ kpi.change }}</span>
                </div>
                <strong>{{ kpi.value }}</strong>
                <p>{{ kpi.label }}</p>
              </article>
            </div>

            <div class="charts-grid">
              <article class="chart-panel glass">
                <div class="panel-head">
                  <div>
                    <h3>الإيرادات الشهرية</h3>
                    <p>نمو مستمر خلال 6 أشهر</p>
                  </div>
                  <span class="positive">+47%</span>
                </div>
                <div class="revenue-bars">
                  <div v-for="item in dashboardStats.monthly_revenue" :key="item.label">
                    <i :style="{ height: barHeight(item.total) }"></i>
                    <small>{{ item.label }}</small>
                  </div>
                </div>
              </article>

              <article class="chart-panel glass">
                <div class="panel-head">
                  <div>
                    <h3>معدل الإشغال</h3>
                    <p>توزيع حالة الوحدات</p>
                  </div>
                  <span class="positive">{{ dashboardStats.kpis.occupancy_rate }}%</span>
                </div>
                <div class="occupancy-ring">
                  <strong>{{ dashboardStats.kpis.units_count }}</strong>
                  <span>وحدة</span>
                </div>
                <div class="legend-row">
                  <span><i class="available"></i> متاحة {{ dashboardStats.unit_statuses.available }}</span>
                  <span><i class="occupied"></i> مشغولة {{ dashboardStats.unit_statuses.occupied }}</span>
                  <span><i class="maintenance"></i> صيانة {{ dashboardStats.unit_statuses.maintenance }}</span>
                </div>
              </article>
            </div>

            <div class="activity-grid">
              <article v-if="can('canViewReservations')" class="chart-panel glass">
                <h3>آخر الحجوزات</h3>
                <div class="mini-list">
                  <div v-for="item in dashboardStats.recent_reservations" :key="item.id">
                    <strong>{{ item.guest_name }}</strong>
                    <span>{{ item.check_in_date }} · {{ item.status }}</span>
                  </div>
                  <div v-if="!dashboardStats.recent_reservations.length"><strong>لا توجد حجوزات بعد</strong><span>ستظهر الحجوزات المسجلة في قاعدة البيانات هنا</span></div>
                </div>
              </article>

              <article v-if="can('canViewHousekeeping') || can('canViewOwnTasks') || can('canViewMaintenance') || can('canViewOwnTickets')" class="chart-panel glass">
                <h3>عمليات اليوم</h3>
                <div class="mini-list">
                  <div v-for="item in dashboardStats.today_operations.housekeeping" :key="item.id">
                    <strong>{{ item.task_type }}</strong>
                    <span>{{ item.priority }} · {{ item.status }}</span>
                  </div>
                  <div v-for="item in dashboardStats.today_operations.maintenance" :key="item.id">
                    <strong>{{ item.title }}</strong>
                    <span>{{ item.priority }} · {{ item.status }}</span>
                  </div>
                  <div v-if="!dashboardStats.today_operations.housekeeping.length && !dashboardStats.today_operations.maintenance.length"><strong>لا توجد مهام بعد</strong><span>المهام المسجلة في قاعدة البيانات ستظهر هنا</span></div>
                </div>
              </article>
            </div>
          </section>

          <section v-else class="resource-page">
            <div class="resource-head">
              <div>
                <h2>{{ pageTitle }}</h2>
                <p>إدارة بياناتك اليومية من مكان واحد وبحسب الصلاحيات الممنوحة لحسابك.</p>
              </div>
              <button v-if="canManageActive" class="btn gradient text-white" type="button">
                <Plus :size="18" />
                إضافة جديد
              </button>
            </div>

            <div v-if="activeTab === 'properties'" class="management-grid">
              <form
                v-if="can('canManageProperties')"
                class="next-form compact glass"
                @submit.prevent="saveProperty"
              >
                <input v-model="propertyForm.name" placeholder="اسم العقار" required />
                <input v-model="propertyForm.name_ar" placeholder="الاسم العربي" />
                <input v-model="propertyForm.address" placeholder="العنوان" required />
                <input v-model="propertyForm.city" placeholder="المدينة" required />
                <input v-model="propertyForm.property_type" placeholder="النوع" required />
                <input v-model.number="propertyForm.total_units" type="number" min="0" placeholder="عدد الوحدات" />
                <select v-model="propertyForm.status">
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                  <option value="maintenance">صيانة</option>
                </select>
                <div class="form-actions">
                  <button class="btn gradient text-white" type="submit" :disabled="saving === 'العقار'">
                    {{ editingPropertyId ? 'تحديث العقار' : 'حفظ العقار' }}
                  </button>
                  <button v-if="editingPropertyId" class="btn ghost" type="button" @click="resetProperty">إلغاء التعديل</button>
                </div>
              </form>

              <article v-for="property in resources.properties" :key="property.id" class="property-card glass">
                <div class="property-image">
                  <img src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80" alt="" />
                  <span>{{ property.status === 'active' ? 'نشط' : property.status }}</span>
                </div>
                <div class="property-body">
                  <h3>{{ property.name_ar || property.name }}</h3>
                  <p>{{ property.address }}, {{ property.city }}</p>
                  <div><strong>{{ property.total_units || 0 }}</strong><span>الوحدات</span></div>
                  <div v-if="can('canManageProperties')" class="record-actions">
                    <button class="icon-text-button" type="button" @click="editProperty(property)">
                      <Pencil :size="16" />
                      تعديل
                    </button>
                    <button
                      class="icon-text-button danger"
                      type="button"
                      :disabled="deletingResource === `/properties/${property.id}`"
                      @click="deleteResource('العقار', `/properties/${property.id}`, 'canManageProperties')"
                    >
                      <Trash2 :size="16" />
                      حذف
                    </button>
                  </div>
                </div>
              </article>
            </div>

            <div v-else class="management-grid list-mode">
              <form
                v-if="activeTab === 'units' && can('canManageUnits')"
                class="next-form compact glass"
                @submit.prevent="saveUnit"
              >
                <select v-model="unitForm.property_id" required>
                  <option disabled value="">اختر العقار</option>
                  <option v-for="property in resources.properties" :key="property.id" :value="property.id">{{ property.name_ar || property.name }}</option>
                </select>
                <input v-model="unitForm.unit_number" placeholder="رقم الوحدة" required />
                <input v-model="unitForm.unit_name" placeholder="اسم الوحدة" />
                <input v-model="unitForm.unit_type" placeholder="النوع" required />
                <input v-model.number="unitForm.base_price" type="number" placeholder="السعر" />
                <select v-model="unitForm.status">
                  <option value="available">متاحة</option>
                  <option value="occupied">مشغولة</option>
                  <option value="cleaning">تنظيف</option>
                  <option value="maintenance">صيانة</option>
                  <option value="blocked">محجوبة</option>
                </select>
                <div class="form-actions">
                  <button class="btn gradient text-white" type="submit" :disabled="saving === 'الوحدة'">
                    {{ editingUnitId ? 'تحديث الوحدة' : 'حفظ الوحدة' }}
                  </button>
                  <button v-if="editingUnitId" class="btn ghost" type="button" @click="resetUnit">إلغاء التعديل</button>
                </div>
              </form>

              <form
                v-if="activeTab === 'reservations' && can('canManageReservations')"
                class="next-form compact glass"
                @submit.prevent="createResource('الحجز', '/reservations', reservationForm, resetReservation, 'canManageReservations')"
              >
                <select v-model="reservationForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option v-for="unit in resources.units" :key="unit.id" :value="unit.id">{{ unit.unit_name || unit.unit_number }}</option>
                </select>
                <input v-model="reservationForm.guest_name" placeholder="اسم الضيف" required />
                <input v-model="reservationForm.guest_email" type="email" placeholder="البريد" required />
                <input v-model="reservationForm.guest_phone" placeholder="الجوال" required />
                <input v-model="reservationForm.check_in_date" type="date" required />
                <input v-model="reservationForm.check_out_date" type="date" required />
                <button class="btn gradient text-white" type="submit">حفظ الحجز</button>
              </form>

              <form
                v-if="activeTab === 'messages' && can('canManageMessages')"
                class="next-form compact glass"
                @submit.prevent="createResource('الرسالة', '/messages', messageForm, resetMessage, 'canManageMessages')"
              >
                <input v-model="messageForm.guest_name" placeholder="اسم الضيف" required />
                <input v-model="messageForm.guest_email" type="email" placeholder="البريد" required />
                <select v-model="messageForm.channel"><option value="direct">مباشر</option><option value="whatsapp">واتساب</option></select>
                <textarea v-model="messageForm.message_content" placeholder="نص الرسالة" required></textarea>
                <button class="btn gradient text-white" type="submit">حفظ الرسالة</button>
              </form>

              <form
                v-if="activeTab === 'housekeeping' && can('canManageHousekeeping')"
                class="next-form compact glass"
                @submit.prevent="createResource('مهمة التنظيف', '/housekeeping-tasks', housekeepingForm, resetHousekeeping, 'canManageHousekeeping')"
              >
                <select v-model="housekeepingForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option v-for="unit in resources.units" :key="unit.id" :value="unit.id">{{ unit.unit_name || unit.unit_number }}</option>
                </select>
                <input v-model="housekeepingForm.scheduled_date" type="date" required />
                <select v-model="housekeepingForm.priority"><option value="medium">متوسط</option><option value="high">مرتفع</option><option value="urgent">عاجل</option></select>
                <textarea v-model="housekeepingForm.notes" placeholder="ملاحظات"></textarea>
                <button class="btn gradient text-white" type="submit">حفظ المهمة</button>
              </form>

              <form
                v-if="activeTab === 'maintenance' && can('canManageMaintenance')"
                class="next-form compact glass"
                @submit.prevent="createResource('تذكرة الصيانة', '/maintenance-tickets', maintenanceForm, resetMaintenance, 'canManageMaintenance')"
              >
                <select v-model="maintenanceForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option v-for="unit in resources.units" :key="unit.id" :value="unit.id">{{ unit.unit_name || unit.unit_number }}</option>
                </select>
                <input v-model="maintenanceForm.title" placeholder="عنوان المشكلة" required />
                <select v-model="maintenanceForm.priority"><option value="medium">متوسط</option><option value="high">مرتفع</option><option value="critical">حرج</option></select>
                <textarea v-model="maintenanceForm.description" placeholder="وصف المشكلة" required></textarea>
                <button class="btn gradient text-white" type="submit">حفظ التذكرة</button>
              </form>

              <template v-if="activeTab === 'units'">
                <article v-for="unit in resources.units" :key="unit.id" class="data-card glass">
                  <strong>{{ unit.unit_name || unit.unit_number }}</strong>
                  <span>{{ unit.property?.name_ar || unit.property?.name || 'بدون عقار' }} · {{ unit.status }} · {{ formatMoney(unit.base_price) }}</span>
                  <div v-if="can('canManageUnits')" class="record-actions">
                    <button class="icon-text-button" type="button" @click="editUnit(unit)">
                      <Pencil :size="16" />
                      تعديل
                    </button>
                    <button
                      class="icon-text-button danger"
                      type="button"
                      :disabled="deletingResource === `/units/${unit.id}`"
                      @click="deleteResource('الوحدة', `/units/${unit.id}`, 'canManageUnits')"
                    >
                      <Trash2 :size="16" />
                      حذف
                    </button>
                  </div>
                </article>
                <article v-if="!resources.units.length" class="data-card glass">
                  <strong>لا توجد وحدات بعد</strong>
                  <span>أضف وحدة جديدة أو تحقق من صلاحيات الحساب الحالي</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'calendar'">
                <article v-for="item in resources.reservations" :key="item.id" class="data-card glass">
                  <strong>{{ item.guest_name }}</strong>
                  <span>{{ item.check_in_date }} إلى {{ item.check_out_date }} · {{ item.status }}</span>
                </article>
                <article v-if="!resources.reservations.length" class="data-card glass">
                  <strong>لا توجد حجوزات في التقويم</strong>
                  <span>أي حجز حقيقي يتم إنشاؤه سيظهر هنا تلقائياً</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'channels'">
                <article v-for="item in dashboardStats.booking_sources" :key="item.source" class="data-card glass">
                  <strong>{{ item.source }}</strong>
                  <span>{{ item.total }} حجز</span>
                </article>
                <article v-if="!dashboardStats.booking_sources.length" class="data-card glass">
                  <strong>لا توجد قنوات حجز بعد</strong>
                  <span>ستُحسب القنوات من حجوزات قاعدة البيانات</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'owners'">
                <article v-for="owner in dashboardStats.owners" :key="owner.id" class="data-card glass">
                  <strong>{{ owner.full_name }}</strong>
                  <span>{{ owner.email }} · {{ owner.owned_units_count || 0 }} وحدة</span>
                </article>
                <article v-if="!dashboardStats.owners.length" class="data-card glass">
                  <strong>لا يوجد ملاك بعد</strong>
                  <span>حسابات الملاك والوحدات المرتبطة بهم ستظهر هنا</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'finance'">
                <article class="data-card glass">
                  <strong>الإيرادات المدفوعة</strong>
                  <span>{{ formatMoney(dashboardStats.finance.paid_revenue) }}</span>
                </article>
                <article class="data-card glass">
                  <strong>الإيرادات غير المحصلة</strong>
                  <span>{{ formatMoney(dashboardStats.finance.unpaid_revenue) }}</span>
                </article>
                <article class="data-card glass">
                  <strong>رسوم الخدمة</strong>
                  <span>{{ formatMoney(dashboardStats.finance.service_fees) }}</span>
                </article>
                <article class="data-card glass">
                  <strong>ضريبة القيمة المضافة</strong>
                  <span>{{ formatMoney(dashboardStats.finance.vat_amount) }}</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'reports'">
                <article class="data-card glass">
                  <strong>إجمالي العقارات</strong>
                  <span>{{ dashboardStats.kpis.properties_count }}</span>
                </article>
                <article class="data-card glass">
                  <strong>إجمالي الوحدات</strong>
                  <span>{{ dashboardStats.kpis.units_count }}</span>
                </article>
                <article class="data-card glass">
                  <strong>إجمالي الحجوزات</strong>
                  <span>{{ dashboardStats.kpis.reservations_count }}</span>
                </article>
                <article class="data-card glass">
                  <strong>معدل الإشغال</strong>
                  <span>{{ dashboardStats.kpis.occupancy_rate }}%</span>
                </article>
              </template>

              <article v-for="item in resources[activeTab] || []" v-else :key="item.id" class="data-card glass">
                <strong>{{ item.name_ar || item.name || item.unit_name || item.guest_name || item.title || item.task_type || item.channel }}</strong>
                <span>{{ item.status || item.priority || item.direction || 'نشط' }}</span>
              </article>

              <article v-if="['profile','settings','support'].includes(activeTab)" class="placeholder glass">
                <h3>{{ pageTitle }}</h3>
                <p>هذا القسم يعتمد على بيانات الحساب الحالي وإعداداته، وسيتم ربط إجراءاته التفصيلية عند إضافة واجهات الإدارة الخاصة به في الباك اند.</p>
              </article>
            </div>
          </section>
        </template>
      </section>
    </section>
  </main>
</template>
