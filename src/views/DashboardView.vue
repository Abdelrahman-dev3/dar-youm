<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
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
} from "lucide-vue-next";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "vue-chartjs";
import http from "@/api/http";
import { useAuthStore } from "@/stores/auth";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
);

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();
const loading = ref(true);
const saving = ref("");
const error = ref("");
const activeTab = ref("overview");
const editingPropertyId = ref("");
const editingUnitId = ref("");
const deletingResource = ref("");
const calendarView = ref("month");
const calendarCursor = ref(startOfDay(new Date()));
const profileSuccess = ref("");
const profileError = ref("");
const passwordSuccess = ref("");
const passwordError = ref("");
const detailSection = ref("");
const detailLoading = ref(false);
const detailError = ref("");
const selectedDetail = ref(null);

const resources = reactive({
  properties: [],
  units: [],
  reservations: [],
  messages: [],
  housekeeping: [],
  maintenance: [],
});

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
});

const propertyForm = reactive({
  owner_id: "",
  name: "",
  name_ar: "",
  address: "",
  city: "Riyadh",
  property_type: "apartment",
  total_units: 1,
  status: "active",
});

const unitForm = reactive({
  property_id: "",
  owner_id: "",
  unit_number: "",
  unit_name: "",
  unit_type: "studio",
  base_price: 250,
  status: "available",
});

const reservationForm = reactive({
  unit_id: "",
  guest_name: "",
  guest_email: "",
  guest_phone: "",
  check_in_date: "",
  check_out_date: "",
  price_per_night: 250,
  status: "confirmed",
  payment_status: "unpaid",
});

const messageForm = reactive({
  guest_name: "",
  guest_email: "",
  channel: "direct",
  direction: "incoming",
  message_content: "",
  requires_action: true,
});

const housekeepingForm = reactive({
  unit_id: "",
  reservation_id: "",
  task_type: "checkout_cleaning",
  priority: "medium",
  status: "pending",
  scheduled_date: "",
  notes: "",
});

const maintenanceForm = reactive({
  unit_id: "",
  title: "",
  description: "",
  category: "other",
  priority: "medium",
  status: "open",
});

const profileForm = reactive({
  full_name: "",
  email: "",
  phone: "",
  company_name: "",
  language_preference: "ar",
});

const passwordForm = reactive({
  current_password: "",
  password: "",
  password_confirmation: "",
});

const menuItems = [
  {
    id: "overview",
    icon: LayoutDashboard,
    label: "لوحة التحكم",
    view: "canViewDashboard",
  },
  {
    id: "properties",
    icon: Building2,
    label: "العقارات",
    view: "canViewProperties",
    manage: "canManageProperties",
  },
  {
    id: "units",
    icon: Home,
    label: "الوحدات",
    view: "canViewUnits",
    manage: "canManageUnits",
  },
  { id: "calendar", icon: Calendar, label: "التقويم", view: "canViewCalendar" },
  {
    id: "reservations",
    icon: BookOpen,
    label: "الحجوزات",
    view: "canViewReservations",
    manage: "canManageReservations",
  },
  { id: "channels", icon: Globe, label: "القنوات", view: "canViewProperties" },
  {
    id: "messages",
    icon: MessageSquare,
    label: "الرسائل",
    view: "canViewMessages",
    manage: "canManageMessages",
    badge: "12",
  },
  {
    id: "housekeeping",
    icon: ClipboardCheck,
    label: "التنظيف",
    viewAny: ["canViewHousekeeping", "canViewOwnTasks"],
    manage: "canManageHousekeeping",
  },
  {
    id: "maintenance",
    icon: Wrench,
    label: "الصيانة",
    viewAny: ["canViewMaintenance", "canViewOwnTickets"],
    manage: "canManageMaintenance",
  },
  {
    id: "owners",
    icon: Users,
    label: "الملاك",
    view: "canViewOwners",
    manage: "canManageOwners",
  },
  {
    id: "finance",
    icon: DollarSign,
    label: "المالية",
    view: "canViewFinance",
    manage: "canManageFinance",
  },
  { id: "reports", icon: BarChart3, label: "التقارير", view: "canViewReports" },
  { id: "profile", icon: User, label: "الملف الشخصي", always: true },
  {
    id: "settings",
    icon: Settings,
    label: "الإعدادات",
    view: "canManageSettings",
  },
  { id: "support", icon: Headphones, label: "الدعم الفني", always: true },
];

const roleLabels = {
  admin: "مدير المنصة",
  property_manager: "مدير العقارات",
  owner: "مالك",
  accountant: "محاسب",
  housekeeping_supervisor: "مشرف النظافة",
  cleaner: "عامل نظافة",
  maintenance_staff: "فني صيانة",
};

const permissions = computed(() => auth.user?.permissions || {});
const roleLabel = computed(
  () => roleLabels[auth.user?.role] || "مستخدم المنصة",
);

const permissionLabels = {
  canViewDashboard: "عرض لوحة التحكم",
  canViewProperties: "عرض العقارات",
  canManageProperties: "إدارة العقارات",
  canViewUnits: "عرض الوحدات",
  canManageUnits: "إدارة الوحدات",
  canViewReservations: "عرض الحجوزات",
  canManageReservations: "إدارة الحجوزات",
  canViewCalendar: "عرض التقويم",
  canViewMessages: "عرض الرسائل",
  canManageMessages: "إدارة الرسائل",
  canViewHousekeeping: "عرض التنظيف",
  canManageHousekeeping: "إدارة التنظيف",
  canViewMaintenance: "عرض الصيانة",
  canManageMaintenance: "إدارة الصيانة",
  canViewFinance: "عرض المالية",
  canManageFinance: "إدارة المالية",
  canViewOwners: "عرض الملاك",
  canManageOwners: "إدارة الملاك",
  canViewReports: "عرض التقارير",
  canManageSettings: "إدارة الإعدادات",
  canViewOwnStatements: "عرض الكشوف الخاصة",
  canViewOwnTasks: "عرض المهام الخاصة",
  canViewOwnTickets: "عرض التذاكر الخاصة",
};

const accountStatusLabel = computed(() =>
  auth.user?.is_active ? "نشط" : "غير مفعل",
);
const languageLabel = computed(() =>
  auth.user?.language_preference === "en" ? "English" : "العربية",
);
const allowedPermissions = computed(() =>
  Object.entries(permissionLabels)
    .filter(([permission]) => permissions.value[permission])
    .map(([permission, label]) => ({ permission, label })),
);

function can(permission) {
  return !permission || permissions.value[permission] === true;
}

function canAny(items = []) {
  return items.some((permission) => can(permission));
}

function canViewItem(item) {
  return item.always || can(item.view) || canAny(item.viewAny);
}

const visibleMenuItems = computed(() => menuItems.filter(canViewItem));
const currentItem = computed(
  () =>
    visibleMenuItems.value.find((item) => item.id === activeTab.value) ||
    visibleMenuItems.value[0],
);
const pageTitle = computed(() => currentItem.value?.label || "لوحة التحكم");
const canManageActive = computed(() =>
  Boolean(currentItem.value?.manage && can(currentItem.value.manage)),
);
const canCreateActive = computed(
  () =>
    canManageActive.value &&
    [
      "properties",
      "units",
      "reservations",
      "messages",
      "housekeeping",
      "maintenance",
    ].includes(activeTab.value),
);
const showPageHeading = computed(() =>
  ["overview", "finance", "calendar", "profile"].includes(activeTab.value),
);
const quickActions = computed(() =>
  [
    {
      id: "reservation",
      label: "إضافة حجز",
      hint: "إنشاء حجز جديد وربطه بالضيف والوحدة",
      tab: "reservations",
      permission: "canManageReservations",
      icon: BookOpen,
    },
    {
      id: "unit",
      label: "إضافة وحدة",
      hint: "إضافة وحدة جديدة وربطها بالعقار",
      tab: "units",
      permission: "canManageUnits",
      icon: Home,
    },
    {
      id: "property",
      label: "إضافة عقار",
      hint: "إدخال عقار جديد وبدء تجهيزه للتشغيل",
      tab: "properties",
      permission: "canManageProperties",
      icon: Building2,
    },
    {
      id: "maintenance",
      label: "طلب صيانة",
      hint: "فتح تذكرة صيانة ومتابعة أولويتها",
      tab: "maintenance",
      permission: "canManageMaintenance",
      icon: Wrench,
    },
  ].filter((item) => can(item.permission) && hasVisibleSection(item.tab)),
);
const systemLanguage = computed(() =>
  auth.user?.language_preference === "en" ? "en" : "ar",
);
const maxMonthlyRevenue = computed(() =>
  Math.max(
    ...dashboardStats.monthly_revenue.map((item) => Number(item.total || 0)),
    1,
  ),
);
const weekdayLabels = [
  "السبت",
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];
const calendarViewLabels = {
  month: "شهري",
  week: "أسبوعي",
  day: "يومي",
};
const messageDirectionLabels = {
  incoming: "واردة",
  outgoing: "صادرة",
};
const maintenanceCategoryLabels = {
  plumbing: "سباكة",
  electrical: "كهرباء",
  hvac: "تكييف",
  appliance: "أجهزة",
  furniture: "أثاث",
  lock: "أقفال",
  door: "باب",
  broken_door: "باب مكسور",
  other: "أخرى",
};
const enumDisplayLabels = {
  pending: { ar: "معلق", en: "Pending" },
  confirmed: { ar: "مؤكد", en: "Confirmed" },
  checked_in: { ar: "مقيم", en: "Checked in" },
  checked_out: { ar: "منتهي", en: "Checked out" },
  completed: { ar: "مكتمل", en: "Completed" },
  cancelled: { ar: "ملغي", en: "Cancelled" },
  active: { ar: "نشط", en: "Active" },
  inactive: { ar: "غير نشط", en: "Inactive" },
  available: { ar: "متاحة", en: "Available" },
  occupied: { ar: "مشغولة", en: "Occupied" },
  cleaning: { ar: "تنظيف", en: "Cleaning" },
  maintenance: { ar: "صيانة", en: "Maintenance" },
  blocked: { ar: "محجوبة", en: "Blocked" },
  unpaid: { ar: "غير مدفوع", en: "Unpaid" },
  partial: { ar: "مدفوع جزئيًا", en: "Partially paid" },
  paid: { ar: "مدفوع", en: "Paid" },
  refunded: { ar: "مسترجع", en: "Refunded" },
  checkout_cleaning: { ar: "تنظيف بعد المغادرة", en: "Checkout cleaning" },
  checkin_preparation: { ar: "تجهيز للوصول", en: "Check-in preparation" },
  turnover: { ar: "تجهيز سريع", en: "Turnover" },
  deep_cleaning: { ar: "تنظيف عميق", en: "Deep cleaning" },
  inspection: { ar: "معاينة", en: "Inspection" },
  low: { ar: "منخفضة", en: "Low" },
  medium: { ar: "متوسطة", en: "Medium" },
  high: { ar: "مرتفعة", en: "High" },
  urgent: { ar: "عاجلة", en: "Urgent" },
  critical: { ar: "حرجة", en: "Critical" },
  assigned: { ar: "مسندة", en: "Assigned" },
  in_progress: { ar: "قيد التنفيذ", en: "In progress" },
  verified: { ar: "تم التحقق", en: "Verified" },
  open: { ar: "مفتوحة", en: "Open" },
  pending_parts: { ar: "بانتظار القطع", en: "Pending parts" },
  closed: { ar: "مغلقة", en: "Closed" },
  incoming: { ar: "واردة", en: "Incoming" },
  outgoing: { ar: "صادرة", en: "Outgoing" },
  direct: { ar: "مباشر", en: "Direct" },
  other: { ar: "أخرى", en: "Other" },
  plumbing: { ar: "سباكة", en: "Plumbing" },
  electrical: { ar: "كهرباء", en: "Electrical" },
  hvac: { ar: "تكييف", en: "HVAC" },
  appliance: { ar: "أجهزة", en: "Appliance" },
  furniture: { ar: "أثاث", en: "Furniture" },
  lock: { ar: "أقفال", en: "Lock" },
  door: { ar: "باب", en: "Door" },
  broken_door: { ar: "باب مكسور", en: "Broken door" },
};
const reservationStatusLabels = {
  pending: "معلق",
  confirmed: "مؤكد",
  checked_in: "مقيم",
  checked_out: "منتهي",
  completed: "مكتمل",
  cancelled: "ملغي",
};

const propertyStatusLabels = {
  active: "Ù†Ø´Ø·",
  inactive: "ØºÙŠØ± Ù†Ø´Ø·",
  maintenance: "ØµÙŠØ§Ù†Ø©",
};
const unitStatusLabels = {
  available: "Ù…ØªØ§Ø­Ø©",
  occupied: "Ù…Ø´ØºÙˆÙ„Ø©",
  cleaning: "ØªÙ†Ø¸ÙŠÙ",
  maintenance: "ØµÙŠØ§Ù†Ø©",
  blocked: "Ù…Ø­Ø¬ÙˆØ¨Ø©",
};
const paymentStatusLabels = {
  unpaid: "ØºÙŠØ± Ù…Ø¯ÙÙˆØ¹",
  partial: "Ù…Ø¯ÙÙˆØ¹ Ø¬Ø²Ø¦ÙŠØ§Ù‹",
  paid: "Ù…Ø¯ÙÙˆØ¹",
  refunded: "Ù…Ø³ØªØ±Ø¬Ø¹",
};
const taskTypeLabels = {
  checkout_cleaning: "ØªÙ†Ø¸ÙŠÙ Ø¨Ø¹Ø¯ Ø§Ù„Ù…ØºØ§Ø¯Ø±Ø©",
  checkin_preparation: "ØªØ¬Ù‡ÙŠØ² Ù„Ù„ÙˆØµÙˆÙ„",
  turnover: "ØªØ¬Ù‡ÙŠØ² Ø³Ø±ÙŠØ¹",
  deep_cleaning: "ØªÙ†Ø¸ÙŠÙ Ø¹Ù…ÙŠÙ‚",
  inspection: "Ù…Ø¹Ø§ÙŠÙ†Ø©",
};
const priorityLabels = {
  low: "Ù…Ù†Ø®ÙØ¶Ø©",
  medium: "Ù…ØªÙˆØ³Ø·Ø©",
  high: "Ù…Ø±ØªÙØ¹Ø©",
  urgent: "Ø¹Ø§Ø¬Ù„Ø©",
  critical: "Ø­Ø±Ø¬Ø©",
};
const housekeepingStatusLabels = {
  pending: "Ù…Ø¹Ù„Ù‚Ø©",
  assigned: "Ù…Ø³Ù†Ø¯Ø©",
  in_progress: "Ù‚ÙŠØ¯ Ø§Ù„ØªÙ†ÙÙŠØ°",
  completed: "Ù…ÙƒØªÙ…Ù„Ø©",
  verified: "ØªÙ… Ø§Ù„ØªØ­Ù‚Ù‚",
};
const maintenanceStatusLabels = {
  open: "Ù…ÙØªÙˆØ­Ø©",
  assigned: "Ù…Ø³Ù†Ø¯Ø©",
  in_progress: "Ù‚ÙŠØ¯ Ø§Ù„ØªÙ†ÙÙŠØ°",
  pending_parts: "Ø¨Ø§Ù†ØªØ¸Ø§Ø± Ø§Ù„Ù‚Ø·Ø¹",
  completed: "Ù…ÙƒØªÙ…Ù„Ø©",
  closed: "Ù…ØºÙ„Ù‚Ø©",
};
const bookingSourceLabels = {
  airbnb: "Airbnb",
  booking_com: "Booking.com",
  agoda: "Agoda",
  vrbo: "VRBO",
  direct: "Ù…Ø¨Ø§Ø´Ø±",
  other: "Ø£Ø®Ø±Ù‰",
};
const detailTabs = [
  "properties",
  "units",
  "reservations",
  "housekeeping",
  "maintenance",
  "owners",
];
const detailEndpoints = {
  properties: { endpoint: "/properties", label: "Ø§Ù„Ø¹Ù‚Ø§Ø±" },
  units: { endpoint: "/units", label: "Ø§Ù„ÙˆØ­Ø¯Ø©" },
  reservations: { endpoint: "/reservations", label: "Ø§Ù„Ø­Ø¬Ø²" },
  housekeeping: {
    endpoint: "/housekeeping-tasks",
    label: "Ù…Ù‡Ù…Ø© Ø§Ù„ØªÙ†Ø¸ÙŠÙ",
  },
  maintenance: {
    endpoint: "/maintenance-tickets",
    label: "ØªØ°ÙƒØ±Ø© Ø§Ù„ØµÙŠØ§Ù†Ø©",
  },
};
const detailEmptyStates = {
  properties:
    "Ø§Ø®ØªØ± Ø¹Ù‚Ø§Ø±Ø§Ù‹ Ù…Ù† Ø§Ù„Ù‚Ø§Ø¦Ù…Ø© Ù„Ø¹Ø±Ø¶ Ø§Ù„Ø¹Ù†Ø§ÙˆÙŠÙ† ÙˆØ§Ù„ÙˆØ­Ø¯Ø§Øª ÙˆØ§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡.",
  units:
    "Ø§Ø®ØªØ± ÙˆØ­Ø¯Ø© Ù„Ø±Ø¤ÙŠØ© ØªÙØ§ØµÙŠÙ„Ù‡Ø§ØŒ Ù…Ø§Ù„ÙƒÙ‡Ø§ØŒ ÙˆØ­Ø§Ù„Ø© Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©.",
  reservations:
    "Ø§Ø®ØªØ± Ø­Ø¬Ø²Ø§Ù‹ Ù„Ù…Ø±Ø§Ø¬Ø¹Ø© Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¶ÙŠÙ ÙˆØ§Ù„Ø¯ÙØ¹ ÙˆØ§Ù„Ù…Ù‡Ø§Ù… Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©.",
  housekeeping:
    "Ø§Ø®ØªØ± Ù…Ù‡Ù…Ø© ØªÙ†Ø¸ÙŠÙ Ù„Ù…Ø¹Ø±ÙØ© Ø§Ù„Ù…ÙˆØ¹Ø¯ ÙˆØ§Ù„Ù…Ø³Ø¤ÙˆÙ„ ÙˆÙ…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„ØªÙ†ÙÙŠØ°.",
  maintenance:
    "Ø§Ø®ØªØ± ØªØ°ÙƒØ±Ø© ØµÙŠØ§Ù†Ø© Ù„Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø£ÙˆÙ„ÙˆÙŠØ© ÙˆØ§Ù„ØªÙƒÙ„ÙØ© ÙˆØ­Ø§Ù„Ø© Ø§Ù„Ù…Ø¹Ø§Ù„Ø¬Ø©.",
  owners:
    "Ø§Ø®ØªØ± Ù…Ø§Ù„ÙƒØ§Ù‹ Ù„Ø±Ø¤ÙŠØ© Ø¨ÙŠØ§Ù†Ø§ØªÙ‡ ÙˆØ§Ù„ÙˆØ­Ø¯Ø§Øª ÙˆØ§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡.",
};

function formatMoney(value) {
  return `ر.س ${Number(value || 0).toLocaleString("en-US")}`;
}

function formatDateTime(value) {
  if (!value) return "غير متوفر";

  return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

const conversations = ref([
  {
    id: 1,
    guest_name: "Ahmed Ali",
    property: "شقة الرياض",
    channel: "booking",
  },
  {
    id: 2,
    guest_name: "Sarah Mohamed",
    property: "فيلا جدة",
    channel: "airbnb",
  },
  {
    id: 3,
    guest_name: "John Smith",
    property: "استديو مكة",
    channel: "direct",
  },
]);

const selectedConversation = ref(conversations.value[0]);

const messages = ref([
  {
    id: 1,
    sender_type: "guest",
    message: "مرحباً، هل يمكنني تسجيل الدخول مبكراً؟",
    time: "10:30",
  },
  {
    id: 2,
    sender_type: "host",
    message: "نعم، يمكنك الوصول الساعة 12 ظهراً.",
    time: "10:31",
  },
]);

const aiSuggestions = ref([
  "نعم، يمكنك الوصول الساعة 12 ظهراً",
  "شكراً لك، نتمنى لك إقامة سعيدة",
  "يمكنك التواصل معنا في أي وقت",
]);

function formatDateOnly(value) {
  const parsed = parseDate(value);
  return parsed
    ? formatDate(parsed, { day: "numeric", month: "long", year: "numeric" })
    : "ØºÙŠØ± Ù…ØªÙˆÙØ±";
}

function uiText(ar, en) {
  return systemLanguage.value === "en" ? en : ar;
}

function normalizeLabelKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function translateKnownValue(value) {
  const key = normalizeLabelKey(value);
  const entry = enumDisplayLabels[key];

  if (!entry) return "";

  return systemLanguage.value === "en" ? entry.en : entry.ar;
}

function displayText(value, fallback = uiText("غير متوفر", "Not available")) {
  if (value === null || value === undefined || value === "") return fallback;
  return translateKnownValue(value) || value;
}

function formatEnum(value) {
  const translated = translateKnownValue(value);
  if (translated) return translated;

  const formatted = String(value || "")
    .replace(/_/g, " ")
    .trim();

  if (systemLanguage.value === "en") {
    return formatted.replace(/\b\w/g, (character) => character.toUpperCase());
  }

  return formatted;
}

function formatLabel(
  map,
  value,
  fallback = uiText("غير متوفر", "Not available"),
) {
  if (value === null || value === undefined || value === "") return fallback;
  return translateKnownValue(value) || map[value] || formatEnum(value);
}

function summarizeText(value, max = 110) {
  const text = String(value || "").trim();
  if (!text) return "";
  return text.length > max ? `${text.slice(0, max).trim()}...` : text;
}

function barHeight(value) {
  return `${Math.max(6, Math.round((Number(value || 0) / maxMonthlyRevenue.value) * 100))}%`;
}

function startOfDay(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
}

function parseDate(value) {
  if (!value) return null;

  const parts = String(value).split("-").map(Number);
  if (parts.length === 3 && parts.every((part) => Number.isFinite(part))) {
    return startOfDay(new Date(parts[0], parts[1] - 1, parts[2]));
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed);
}

function addDays(date, amount) {
  const value = startOfDay(date);
  value.setDate(value.getDate() + amount);
  return value;
}

function addMonths(date, amount) {
  const value = startOfDay(date);
  value.setDate(1);
  value.setMonth(value.getMonth() + amount);
  return value;
}

function startOfMonth(date) {
  const value = startOfDay(date);
  value.setDate(1);
  return value;
}

function startOfWeek(date) {
  const value = startOfDay(date);
  const offset = (value.getDay() + 1) % 7;
  return addDays(value, -offset);
}

function isSameDay(first, second) {
  return first && second && first.getTime() === second.getTime();
}

function isSameMonth(first, second) {
  return (
    first &&
    second &&
    first.getMonth() === second.getMonth() &&
    first.getFullYear() === second.getFullYear()
  );
}

function formatDate(date, options) {
  return new Intl.DateTimeFormat("ar-SA-u-ca-gregory", options).format(date);
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function reservationStatusClass(status) {
  switch (status) {
    case "confirmed":
    case "checked_in":
      return "is-confirmed";
    case "pending":
      return "is-pending";
    case "cancelled":
      return "is-cancelled";
    default:
      return "is-neutral";
  }
}

function occupancyTone(rate) {
  if (rate >= 80) return "is-busy";
  if (rate >= 40) return "is-medium";
  if (rate > 0) return "is-light";
  return "is-open";
}

const calendarReservations = computed(() =>
  resources.reservations
    .map((item) => {
      const start = parseDate(item.check_in_date);
      if (!start) return null;

      const checkout = parseDate(item.check_out_date);
      const end = checkout && checkout > start ? checkout : addDays(start, 1);

      return {
        ...item,
        start,
        end,
        guestLabel: item.guest_name || "حجز بدون اسم",
        unitLabel:
          item.unit?.unit_name || item.unit?.unit_number || "وحدة غير معروفة",
        propertyLabel:
          item.unit?.property?.name_ar || item.unit?.property?.name || "",
        statusLabel: formatLabel(
          reservationStatusLabels,
          item.status,
          uiText("نشط", "Active"),
        ),
        statusClass: reservationStatusClass(item.status),
      };
    })
    .filter(Boolean)
    .sort((first, second) => first.start - second.start),
);

function reservationsForDate(date) {
  return calendarReservations.value.filter(
    (reservation) => reservation.start <= date && date < reservation.end,
  );
}

function buildCalendarDay(date) {
  const reservations = reservationsForDate(date);
  const occupiedUnitIds = new Set(
    reservations.map((reservation) => reservation.unit_id).filter(Boolean),
  );
  const totalUnits = resources.units.length || occupiedUnitIds.size;
  const occupiedUnits = occupiedUnitIds.size;
  const availableUnits = totalUnits
    ? Math.max(totalUnits - occupiedUnits, 0)
    : 0;
  const occupancyRate = totalUnits
    ? Math.round((occupiedUnits / totalUnits) * 100)
    : reservations.length
      ? 100
      : 0;

  return {
    key: dayKey(date),
    date,
    dayNumber: formatDate(date, { day: "numeric" }),
    shortLabel: formatDate(date, { weekday: "short", day: "numeric" }),
    fullLabel: formatDate(date, {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
    reservations,
    totalUnits,
    occupiedUnits,
    availableUnits,
    occupancyRate,
    occupancyTone: occupancyTone(occupancyRate),
    isToday: isSameDay(date, startOfDay(new Date())),
    isCurrentMonth: isSameMonth(date, calendarCursor.value),
  };
}

const calendarTitle = computed(() => {
  if (calendarView.value === "month") {
    return formatDate(calendarCursor.value, { month: "long", year: "numeric" });
  }

  if (calendarView.value === "week") {
    const weekStart = startOfWeek(calendarCursor.value);
    const weekEnd = addDays(weekStart, 6);
    return `${formatDate(weekStart, { day: "numeric", month: "short" })} - ${formatDate(weekEnd, { day: "numeric", month: "short", year: "numeric" })}`;
  }

  return formatDate(calendarCursor.value, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
});

const calendarMonthDays = computed(() => {
  const firstCell = startOfWeek(startOfMonth(calendarCursor.value));
  return Array.from({ length: 42 }, (_, index) =>
    buildCalendarDay(addDays(firstCell, index)),
  );
});

const calendarWeekDays = computed(() => {
  const weekStart = startOfWeek(calendarCursor.value);
  return Array.from({ length: 7 }, (_, index) =>
    buildCalendarDay(addDays(weekStart, index)),
  );
});

const calendarCurrentDay = computed(() =>
  buildCalendarDay(calendarCursor.value),
);
const calendarUnitsForDay = computed(() => {
  const reservations = reservationsForDate(calendarCursor.value);

  return resources.units
    .map((unit) => {
      const reservation = reservations.find((item) => item.unit_id === unit.id);
      return {
        id: unit.id,
        name: unit.unit_name || unit.unit_number || "وحدة غير معروفة",
        property: unit.property?.name_ar || unit.property?.name || "",
        occupied: Boolean(reservation),
        reservation,
      };
    })
    .sort((first, second) => Number(second.occupied) - Number(first.occupied));
});

function setCalendarView(view) {
  calendarView.value = view;

  if (view === "month") {
    calendarCursor.value = startOfMonth(calendarCursor.value);
    return;
  }

  if (view === "week") {
    calendarCursor.value = startOfWeek(calendarCursor.value);
    return;
  }

  calendarCursor.value = startOfDay(calendarCursor.value);
}

function moveCalendar(direction) {
  if (calendarView.value === "month") {
    calendarCursor.value = addMonths(calendarCursor.value, direction);
    return;
  }

  if (calendarView.value === "week") {
    calendarCursor.value = addDays(calendarCursor.value, direction * 7);
    return;
  }

  calendarCursor.value = addDays(calendarCursor.value, direction);
}

function jumpToToday() {
  calendarCursor.value = startOfDay(new Date());
}

function openCalendarDay(date) {
  calendarCursor.value = startOfDay(date);
  calendarView.value = "day";
}

function syncProfileForms() {
  Object.assign(profileForm, {
    full_name: auth.user?.full_name || "",
    email: auth.user?.email || "",
    phone: auth.user?.phone || "",
    company_name: auth.user?.company_name || "",
    language_preference: auth.user?.language_preference || "ar",
  });
}

const availableOwners = computed(() => dashboardStats.owners || []);
const selectedUnitProperty = computed(
  () =>
    resources.properties.find(
      (property) => property.id === unitForm.property_id,
    ) || null,
);
const reservationsForHousekeeping = computed(() =>
  resources.reservations.filter(
    (reservation) => reservation.unit_id === housekeepingForm.unit_id,
  ),
);

function syncPropertyOwnerDefaults() {
  if (!propertyForm.owner_id && availableOwners.value.length) {
    propertyForm.owner_id = availableOwners.value[0].id;
  }
}

function syncUnitOwnerFromProperty() {
  const propertyOwnerId =
    selectedUnitProperty.value?.owner_id ||
    selectedUnitProperty.value?.owner?.id ||
    "";
  if (
    !unitForm.owner_id ||
    (selectedUnitProperty.value && unitForm.owner_id !== propertyOwnerId)
  ) {
    unitForm.owner_id = propertyOwnerId;
  }
}

function syncHousekeepingReservationFromUnit() {
  if (
    !reservationsForHousekeeping.value.some(
      (reservation) => reservation.id === housekeepingForm.reservation_id,
    )
  ) {
    housekeepingForm.reservation_id =
      reservationsForHousekeeping.value[0]?.id || "";
  }
}

function hasVisibleSection(section) {
  return visibleMenuItems.value.some((item) => item.id === section);
}

function closeDetail() {
  detailSection.value = "";
  detailLoading.value = false;
  detailError.value = "";
  selectedDetail.value = null;
}

function buildOwnerDetail(owner) {
  const units = resources.units.filter(
    (unit) => unit.owner_id === owner.id || unit.owner?.id === owner.id,
  );
  const properties = resources.properties.filter(
    (property) =>
      property.owner_id === owner.id || property.owner?.id === owner.id,
  );
  const reservations = resources.reservations.filter((reservation) =>
    units.some((unit) => unit.id === reservation.unit_id),
  );

  return {
    ...owner,
    units,
    properties,
    reservations,
  };
}

async function openDetail(section, itemOrId) {
  const config = detailEndpoints[section];
  const itemId = typeof itemOrId === "object" ? itemOrId?.id : itemOrId;

  if (!detailTabs.includes(section) || !itemId) return;

  detailSection.value = section;
  detailLoading.value = true;
  detailError.value = "";
  selectedDetail.value = typeof itemOrId === "object" ? itemOrId : null;

  try {
    if (section === "owners") {
      const owner =
        typeof itemOrId === "object"
          ? itemOrId
          : dashboardStats.owners.find((item) => item.id === itemId);
      if (!owner) throw new Error("owner_not_found");
      selectedDetail.value = buildOwnerDetail(owner);
      return;
    }

    const response = await http.get(`${config.endpoint}/${itemId}`);
    selectedDetail.value = response.data?.data || response.data;
  } catch (err) {
    detailError.value =
      err.response?.data?.message ||
      `ØªØ¹Ø°Ø± ØªØ­Ù…ÙŠÙ„ ØªÙØ§ØµÙŠÙ„ ${config?.label || ""}`.trim();
  } finally {
    detailLoading.value = false;
  }
}

async function openLinkedDetail(section, itemId) {
  if (!hasVisibleSection(section)) return;

  if (activeTab.value !== section) {
    await goToTab(section);
    await nextTick();
  }

  await openDetail(section, itemId);
}

const detailRecord = computed(() =>
  detailSection.value === activeTab.value ? selectedDetail.value : null,
);
const showDetailPanel = computed(() => detailTabs.includes(activeTab.value));
const detailPrompt = computed(() => detailEmptyStates[activeTab.value] || "");

const detailTitle = computed(() => {
  const record = detailRecord.value;
  if (!record) return pageTitle.value;

  switch (activeTab.value) {
    case "properties":
      return record.name_ar || record.name || "ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø¹Ù‚Ø§Ø±";
    case "units":
      return (
        record.unit_name || record.unit_number || "ØªÙØ§ØµÙŠÙ„ Ø§Ù„ÙˆØ­Ø¯Ø©"
      );
    case "reservations":
      return record.guest_name || "ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ø­Ø¬Ø²";
    case "housekeeping":
      return formatLabel(
        taskTypeLabels,
        record.task_type,
        "Ù…Ù‡Ù…Ø© Ø§Ù„ØªÙ†Ø¸ÙŠÙ",
      );
    case "maintenance":
      return record.title || "ØªØ°ÙƒØ±Ø© Ø§Ù„ØµÙŠØ§Ù†Ø©";
    case "owners":
      return record.full_name || "ØªÙØ§ØµÙŠÙ„ Ø§Ù„Ù…Ø§Ù„Ùƒ";
    default:
      return pageTitle.value;
  }
});

const detailSubtitle = computed(() => {
  const record = detailRecord.value;
  if (!record) return "";

  switch (activeTab.value) {
    case "properties":
      return [record.address, record.city].filter(Boolean).join(" Â· ");
    case "units":
      return [
        record.property?.name_ar || record.property?.name,
        formatLabel(unitStatusLabels, record.status),
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "reservations":
      return [
        record.unit?.unit_name || record.unit?.unit_number,
        record.unit?.property?.name_ar || record.unit?.property?.name,
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "housekeeping":
      return [
        record.unit?.unit_name || record.unit?.unit_number,
        record.unit?.property?.name_ar || record.unit?.property?.name,
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "maintenance":
      return [
        record.unit?.unit_name || record.unit?.unit_number,
        record.unit?.property?.name_ar || record.unit?.property?.name,
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "owners":
      return [record.email, record.company_name].filter(Boolean).join(" Â· ");
    default:
      return "";
  }
});

const detailBadges = computed(() => {
  const record = detailRecord.value;
  if (!record) return [];

  switch (activeTab.value) {
    case "properties":
      return [
        formatLabel(propertyStatusLabels, record.status),
        `${record.units?.length || record.total_units || 0} ÙˆØ­Ø¯Ø©`,
      ];
    case "units":
      return [
        formatLabel(unitStatusLabels, record.status),
        displayText(record.unit_type, "Ø¨Ø¯ÙˆÙ† Ù†ÙˆØ¹"),
      ];
    case "reservations":
      return [
        formatLabel(reservationStatusLabels, record.status),
        formatLabel(paymentStatusLabels, record.payment_status),
        formatLabel(
          bookingSourceLabels,
          record.booking_source,
          "Ù…ØµØ¯Ø± ØºÙŠØ± Ù…Ø­Ø¯Ø¯",
        ),
      ];
    case "housekeeping":
      return [
        formatLabel(housekeepingStatusLabels, record.status),
        formatLabel(priorityLabels, record.priority),
      ];
    case "maintenance":
      return [
        formatLabel(maintenanceStatusLabels, record.status),
        formatLabel(priorityLabels, record.priority),
        formatLabel(
          maintenanceCategoryLabels,
          record.category,
          uiText("بدون تصنيف", "Uncategorized"),
        ),
      ];
    case "owners":
      return [
        roleLabels[record.role] || displayText(record.role, "Ù…Ø§Ù„Ùƒ"),
        `${record.owned_units_count || record.units?.length || 0} ÙˆØ­Ø¯Ø©`,
      ];
    default:
      return [];
  }
});

const detailFacts = computed(() => {
  const record = detailRecord.value;
  if (!record) return [];

  switch (activeTab.value) {
    case "properties":
      return [
        {
          label: "Ù†ÙˆØ¹ Ø§Ù„Ø¹Ù‚Ø§Ø±",
          value: displayText(record.property_type),
        },
        { label: "Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©", value: displayText(record.city) },
        { label: "Ø§Ù„Ø¹Ù†ÙˆØ§Ù†", value: displayText(record.address) },
        {
          label: "Ø§Ù„Ø¥Ø¯Ø±Ø§Ø¬",
          value: record.is_listed ? "Ù…ÙØ¯Ø±Ø¬" : "ØºÙŠØ± Ù…ÙØ¯Ø±Ø¬",
        },
        {
          label: "Ø§Ù„Ù…Ø¯ÙŠØ± Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„",
          value:
            record.user?.full_name || record.user?.email || "ØºÙŠØ± Ù…ØªÙˆÙØ±",
        },
        {
          label: "Ø¢Ø®Ø± ØªØ­Ø¯ÙŠØ«",
          value: formatDateTime(record.updated_at),
        },
      ];
    case "units":
      return [
        {
          label: "Ø±Ù‚Ù… Ø§Ù„ÙˆØ­Ø¯Ø©",
          value: displayText(record.unit_number),
        },
        { label: "Ø§Ù„Ù†ÙˆØ¹", value: displayText(record.unit_type) },
        {
          label: "Ø§Ù„Ø¹Ù‚Ø§Ø±",
          value:
            record.property?.name_ar ||
            record.property?.name ||
            "ØºÙŠØ± Ù…Ø±ØªØ¨Ø·",
        },
        {
          label: "Ø§Ù„Ù…Ø§Ù„Ùƒ",
          value:
            record.owner?.full_name ||
            record.owner?.email ||
            "ØºÙŠØ± Ù…Ø±Ø¨ÙˆØ·",
        },
        {
          label: "Ø§Ù„Ø³Ø¹Ø± Ø§Ù„Ø£Ø³Ø§Ø³ÙŠ",
          value: formatMoney(record.base_price),
        },
        {
          label: "Ø§Ù„Ø·Ø§Ù‚Ø© Ø§Ù„Ø§Ø³ØªÙŠØ¹Ø§Ø¨ÙŠØ©",
          value: displayText(record.max_guests),
        },
        { label: "ØºØ±Ù Ø§Ù„Ù†ÙˆÙ…", value: displayText(record.bedrooms) },
        {
          label: "Ø¯ÙˆØ±Ø§Øª Ø§Ù„Ù…ÙŠØ§Ù‡",
          value: displayText(record.bathrooms),
        },
        {
          label: "Ø§Ù„Ù…Ø³Ø§Ø­Ø©",
          value: record.size_sqm
            ? `${record.size_sqm} Ù…Â²`
            : "ØºÙŠØ± Ù…ØªÙˆÙØ±",
        },
        { label: "Ø§Ù„Ø¯ÙˆØ±", value: displayText(record.floor_number) },
      ];
    case "reservations":
      return [
        {
          label: "Ø§Ù„ÙˆØ­Ø¯Ø©",
          value:
            record.unit?.unit_name ||
            record.unit?.unit_number ||
            "ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙØ©",
        },
        {
          label: "Ø§Ù„Ø¹Ù‚Ø§Ø±",
          value:
            record.unit?.property?.name_ar ||
            record.unit?.property?.name ||
            "ØºÙŠØ± Ù…Ø±ØªØ¨Ø·",
        },
        {
          label: "Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ",
          value: displayText(record.guest_email),
        },
        {
          label: "Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„",
          value: displayText(record.guest_phone),
        },
        {
          label: "ØªØ§Ø±ÙŠØ® Ø§Ù„ÙˆØµÙˆÙ„",
          value: formatDateOnly(record.check_in_date),
        },
        {
          label: "ØªØ§Ø±ÙŠØ® Ø§Ù„Ù…ØºØ§Ø¯Ø±Ø©",
          value: formatDateOnly(record.check_out_date),
        },
        { label: "Ø¹Ø¯Ø¯ Ø§Ù„Ù„ÙŠØ§Ù„ÙŠ", value: displayText(record.nights) },
        { label: "Ø¹Ø¯Ø¯ Ø§Ù„Ø¶ÙŠÙˆÙ", value: displayText(record.guest_count) },
        {
          label: "Ø³Ø¹Ø± Ø§Ù„Ù„ÙŠÙ„Ø©",
          value: formatMoney(record.price_per_night),
        },
        { label: "Ø§Ù„Ø¥Ø¬Ù…Ø§Ù„ÙŠ", value: formatMoney(record.total_amount) },
        {
          label: "Ø­Ø§Ù„Ø© Ø§Ù„Ø¯ÙØ¹",
          value: formatLabel(paymentStatusLabels, record.payment_status),
        },
        {
          label: "Ø±Ù‚Ù… Ø§Ù„Ù…Ø±Ø¬Ø¹",
          value: displayText(record.booking_reference),
        },
      ];
    case "housekeeping":
      return [
        {
          label: "Ø§Ù„ÙˆØ­Ø¯Ø©",
          value:
            record.unit?.unit_name ||
            record.unit?.unit_number ||
            "ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙØ©",
        },
        {
          label: "Ø§Ù„Ø¹Ù‚Ø§Ø±",
          value:
            record.unit?.property?.name_ar ||
            record.unit?.property?.name ||
            "ØºÙŠØ± Ù…Ø±ØªØ¨Ø·",
        },
        { label: "Ø§Ù„Ù…ÙˆØ¹Ø¯", value: formatDateOnly(record.scheduled_date) },
        { label: "Ø§Ù„ÙˆÙ‚Øª", value: displayText(record.scheduled_time) },
        {
          label: "Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„",
          value:
            record.assignee?.full_name ||
            record.assignee?.email ||
            "ØºÙŠØ± Ù…Ø³Ù†Ø¯Ø©",
        },
        {
          label: "Ø§Ù„Ø­Ø¬Ø² Ø§Ù„Ù…Ø±ØªØ¨Ø·",
          value: record.reservation?.guest_name || "Ù„Ø§ ÙŠÙˆØ¬Ø¯",
        },
        {
          label: "Ø§Ù„Ù…Ø¯Ø© Ø§Ù„Ù…ØªÙˆÙ‚Ø¹Ø©",
          value: record.estimated_duration_minutes
            ? `${record.estimated_duration_minutes} Ø¯Ù‚ÙŠÙ‚Ø©`
            : "ØºÙŠØ± Ù…ØªÙˆÙØ±",
        },
        {
          label: "Ø¨Ø¯Ø¡ Ø§Ù„ØªÙ†ÙÙŠØ°",
          value: formatDateTime(record.started_at),
        },
        { label: "Ø§Ù„Ø¥Ù†Ù‡Ø§Ø¡", value: formatDateTime(record.completed_at) },
      ];
    case "maintenance":
      return [
        {
          label: "Ø§Ù„ÙˆØ­Ø¯Ø©",
          value:
            record.unit?.unit_name ||
            record.unit?.unit_number ||
            "ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙØ©",
        },
        {
          label: "Ø§Ù„Ø¹Ù‚Ø§Ø±",
          value:
            record.unit?.property?.name_ar ||
            record.unit?.property?.name ||
            "ØºÙŠØ± Ù…Ø±ØªØ¨Ø·",
        },
        {
          label: "Ø§Ù„ØªØµÙ†ÙŠÙ",
          value: formatLabel(
            maintenanceCategoryLabels,
            record.category,
            uiText("غير متوفر", "Not available"),
          ),
        },
        {
          label: "Ø§Ù„Ù…Ø¨Ù„Ù‘Øº",
          value:
            record.reporter?.full_name ||
            record.reporter?.email ||
            "ØºÙŠØ± Ù…Ø¹Ø±ÙˆÙ",
        },
        {
          label: "Ø§Ù„Ù…Ø³Ø¤ÙˆÙ„",
          value:
            record.assignee?.full_name ||
            record.assignee?.email ||
            "ØºÙŠØ± Ù…Ø³Ù†Ø¯Ø©",
        },
        {
          label: "ØªØ§Ø±ÙŠØ® Ø§Ù„Ø§Ø³ØªØ­Ù‚Ø§Ù‚",
          value: formatDateOnly(record.due_date),
        },
        {
          label: "Ø§Ù„ØªÙƒÙ„ÙØ© Ø§Ù„Ù…ØªÙˆÙ‚Ø¹Ø©",
          value: formatMoney(record.estimated_cost),
        },
        {
          label: "Ø§Ù„ØªÙƒÙ„ÙØ© Ø§Ù„ÙØ¹Ù„ÙŠØ©",
          value: formatMoney(record.actual_cost),
        },
        {
          label: "Ø¨Ø¯Ø¡ Ø§Ù„ØªÙ†ÙÙŠØ°",
          value: formatDateTime(record.started_at),
        },
        { label: "Ø§Ù„Ø¥ØºÙ„Ø§Ù‚", value: formatDateTime(record.completed_at) },
      ];
    case "owners":
      return [
        {
          label: "Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ",
          value: displayText(record.email),
        },
        { label: "Ø±Ù‚Ù… Ø§Ù„Ø¬ÙˆØ§Ù„", value: displayText(record.phone) },
        { label: "Ø§Ù„Ø´Ø±ÙƒØ©", value: displayText(record.company_name) },
        {
          label: "Ø§Ù„Ø¯ÙˆØ±",
          value:
            roleLabels[record.role] || displayText(record.role, "Ù…Ø§Ù„Ùƒ"),
        },
        {
          label: "Ø­Ø§Ù„Ø© Ø§Ù„Ø­Ø³Ø§Ø¨",
          value: record.is_active ? "Ù†Ø´Ø·" : "ØºÙŠØ± Ù…ÙØ¹Ù„",
        },
        {
          label: "Ø¢Ø®Ø± Ø¯Ø®ÙˆÙ„",
          value: formatDateTime(record.last_login_at),
        },
      ];
    default:
      return [];
  }
});

const detailMetrics = computed(() => {
  const record = detailRecord.value;
  if (!record) return [];

  switch (activeTab.value) {
    case "properties": {
      const units = record.units || [];
      const reservationsCount = units.reduce(
        (total, unit) => total + (unit.reservations?.length || 0),
        0,
      );
      return [
        {
          label: "Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„ÙˆØ­Ø¯Ø§Øª",
          value: units.length || record.total_units || 0,
        },
        {
          label: "ÙˆØ­Ø¯Ø§Øª Ù…ØªØ§Ø­Ø©",
          value: units.filter((unit) => unit.status === "available").length,
        },
        {
          label: "ÙˆØ­Ø¯Ø§Øª Ù…Ø´ØºÙˆÙ„Ø©",
          value: units.filter((unit) => unit.status === "occupied").length,
        },
        {
          label: "Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©",
          value: reservationsCount,
        },
      ];
    }
    case "units": {
      const reservations = record.reservations || [];
      return [
        { label: "Ø¹Ø¯Ø¯ Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª", value: reservations.length },
        {
          label: "Ø­Ø¬ÙˆØ²Ø§Øª Ù†Ø´Ø·Ø©",
          value: reservations.filter((item) =>
            ["pending", "confirmed", "checked_in"].includes(item.status),
          ).length,
        },
        { label: "Ø³Ø¹Ø± Ø§Ù„ÙˆØ­Ø¯Ø©", value: formatMoney(record.base_price) },
      ];
    }
    case "reservations":
      return [
        { label: "Ø¹Ø¯Ø¯ Ø§Ù„Ø±Ø³Ø§Ø¦Ù„", value: record.messages?.length || 0 },
        {
          label: "Ù…Ù‡Ø§Ù… Ø§Ù„ØªÙ†Ø¸ÙŠÙ",
          value:
            record.housekeeping_tasks?.length ||
            record.housekeepingTasks?.length ||
            0,
        },
        {
          label: "Ø¥Ø¬Ù…Ø§Ù„ÙŠ Ø§Ù„Ø­Ø¬Ø²",
          value: formatMoney(record.total_amount),
        },
      ];
    case "housekeeping":
      return [
        {
          label: "Ø¹Ù†Ø§ØµØ± Ø§Ù„Ù‚Ø§Ø¦Ù…Ø©",
          value: record.checklist?.length || 0,
        },
        { label: "ØµÙˆØ± Ù‚Ø¨Ù„", value: record.before_photos?.length || 0 },
        { label: "ØµÙˆØ± Ø¨Ø¹Ø¯", value: record.after_photos?.length || 0 },
      ];
    case "maintenance":
      return [
        {
          label: "Ø§Ù„ØªÙƒÙ„ÙØ© Ø§Ù„Ù…ØªÙˆÙ‚Ø¹Ø©",
          value: formatMoney(record.estimated_cost),
        },
        {
          label: "Ø§Ù„ØªÙƒÙ„ÙØ© Ø§Ù„ÙØ¹Ù„ÙŠØ©",
          value: formatMoney(record.actual_cost),
        },
        { label: "Ø§Ù„Ù…Ø±ÙÙ‚Ø§Øª", value: record.photos?.length || 0 },
      ];
    case "owners": {
      const units = record.units || [];
      const reservations = record.reservations || [];
      return [
        {
          label: "Ø§Ù„ÙˆØ­Ø¯Ø§Øª",
          value: record.owned_units_count || units.length || 0,
        },
        {
          label: "Ø§Ù„ÙˆØ­Ø¯Ø§Øª Ø§Ù„Ù…Ø´ØºÙˆÙ„Ø©",
          value: units.filter((unit) => unit.status === "occupied").length,
        },
        {
          label: "Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù†Ø´Ø·Ø©",
          value: reservations.filter((item) =>
            ["pending", "confirmed", "checked_in"].includes(item.status),
          ).length,
        },
      ];
    }
    default:
      return [];
  }
});

const detailNotes = computed(() => {
  const record = detailRecord.value;
  if (!record) return [];

  switch (activeTab.value) {
    case "properties":
      return [
        {
          title: "ÙˆØµÙ Ø§Ù„Ø¹Ù‚Ø§Ø±",
          body: record.description || record.description_ar || "",
        },
        {
          title: "Ø§Ù„Ù…Ø±Ø§ÙÙ‚",
          body: Array.isArray(record.amenities)
            ? record.amenities.join("ØŒ ")
            : "",
        },
      ].filter((item) => item.body);
    case "units":
      return [
        {
          title: "Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„ØªÙ†Ø¸ÙŠÙ",
          body: record.cleaning_notes || "",
        },
        {
          title: "Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„ØµÙŠØ§Ù†Ø©",
          body: record.maintenance_notes || "",
        },
        {
          title: "Ø§Ù„Ù…Ø±Ø§ÙÙ‚",
          body: Array.isArray(record.amenities)
            ? record.amenities.join("ØŒ ")
            : "",
        },
      ].filter((item) => item.body);
    case "reservations":
      return [
        { title: "Ø·Ù„Ø¨Ø§Øª Ø®Ø§ØµØ©", body: record.special_requests || "" },
        {
          title: "Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø¯Ø§Ø®Ù„ÙŠØ©",
          body: record.internal_notes || "",
        },
      ].filter((item) => item.body);
    case "housekeeping":
      return [
        { title: "Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„Ù…Ù‡Ù…Ø©", body: record.notes || "" },
        {
          title: "Ù…Ø´Ø§ÙƒÙ„ ØªÙ… Ø±ØµØ¯Ù‡Ø§",
          body: record.issues_found || "",
        },
      ].filter((item) => item.body);
    case "maintenance":
      return [
        { title: "ÙˆØµÙ Ø§Ù„Ù…Ø´ÙƒÙ„Ø©", body: record.description || "" },
        {
          title: "Ù…Ù„Ø§Ø­Ø¸Ø§Øª Ø§Ù„Ù…Ø¹Ø§Ù„Ø¬Ø©",
          body: record.resolution_notes || "",
        },
      ].filter((item) => item.body);
    default:
      return [];
  }
});

const detailRelatedSections = computed(() => {
  const record = detailRecord.value;
  if (!record) return [];

  switch (activeTab.value) {
    case "properties":
      return [
        {
          title: "Ø§Ù„ÙˆØ­Ø¯Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©",
          empty: "Ù„Ø§ ØªÙˆØ¬Ø¯ ÙˆØ­Ø¯Ø§Øª Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø¹Ù‚Ø§Ø±.",
          items: (record.units || []).slice(0, 8).map((unit) => ({
            id: unit.id,
            section: "units",
            title: unit.unit_name || unit.unit_number || "ÙˆØ­Ø¯Ø©",
            subtitle: `${formatLabel(unitStatusLabels, unit.status)} Â· ${formatMoney(unit.base_price)}`,
          })),
        },
      ];
    case "units":
      return [
        {
          title: "Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©",
          empty:
            "Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø¬ÙˆØ²Ø§Øª Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ù‡ Ø§Ù„ÙˆØ­Ø¯Ø©.",
          items: (record.reservations || []).slice(0, 8).map((reservation) => ({
            id: reservation.id,
            section: "reservations",
            title: reservation.guest_name || "Ø¶ÙŠÙ",
            subtitle: `${formatDateOnly(reservation.check_in_date)} Â· ${formatLabel(reservationStatusLabels, reservation.status)}`,
          })),
        },
      ];
    case "reservations":
      return [
        {
          title: "Ø§Ù„Ø±Ø³Ø§Ø¦Ù„ Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø©",
          empty: "Ù„Ø§ ØªÙˆØ¬Ø¯ Ø±Ø³Ø§Ø¦Ù„ Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø­Ø¬Ø².",
          items: (record.messages || []).slice(0, 6).map((message) => ({
            id: message.id,
            title: message.channel || "Ø±Ø³Ø§Ù„Ø©",
            subtitle: summarizeText(
              message.message_content || message.content || "",
            ),
          })),
        },
        {
          title: "Ù…Ù‡Ø§Ù… Ø§Ù„ØªÙ†Ø¸ÙŠÙ",
          empty:
            "Ù„Ø§ ØªÙˆØ¬Ø¯ Ù…Ù‡Ø§Ù… ØªÙ†Ø¸ÙŠÙ Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ø§ Ø§Ù„Ø­Ø¬Ø².",
          items: (record.housekeeping_tasks || record.housekeepingTasks || [])
            .slice(0, 6)
            .map((task) => ({
              id: task.id,
              section: "housekeeping",
              title: formatLabel(
                taskTypeLabels,
                task.task_type,
                "Ù…Ù‡Ù…Ø© ØªÙ†Ø¸ÙŠÙ",
              ),
              subtitle: `${formatDateOnly(task.scheduled_date)} Â· ${formatLabel(housekeepingStatusLabels, task.status)}`,
            })),
        },
      ];
    case "housekeeping":
      return [
        {
          title: "Ø§Ù„Ø­Ø¬Ø² Ø§Ù„Ù…Ø±ØªØ¨Ø·",
          empty: "Ù„Ø§ ÙŠÙˆØ¬Ø¯ Ø­Ø¬Ø² Ù…Ø±ØªØ¨Ø· Ø¨Ù‡Ø°Ù‡ Ø§Ù„Ù…Ù‡Ù…Ø©.",
          items: record.reservation
            ? [
                {
                  id: record.reservation.id,
                  section: "reservations",
                  title: record.reservation.guest_name || "Ø¶ÙŠÙ",
                  subtitle: `${formatDateOnly(record.reservation.check_in_date)} Â· ${formatLabel(reservationStatusLabels, record.reservation.status)}`,
                },
              ]
            : [],
        },
      ];
    case "maintenance":
      return [
        {
          title: "Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„ÙˆØ­Ø¯Ø©",
          empty: "Ù„Ø§ ØªÙˆØ¬Ø¯ ÙˆØ­Ø¯Ø© Ù…Ø±ØªØ¨Ø·Ø©.",
          items: record.unit
            ? [
                {
                  id: record.unit.id,
                  section: "units",
                  title:
                    record.unit.unit_name ||
                    record.unit.unit_number ||
                    "ÙˆØ­Ø¯Ø©",
                  subtitle: `${record.unit.property?.name_ar || record.unit.property?.name || "Ø¨Ø¯ÙˆÙ† Ø¹Ù‚Ø§Ø±"} Â· ${formatLabel(unitStatusLabels, record.unit.status)}`,
                },
              ]
            : [],
        },
      ];
    case "owners":
      return [
        {
          title: "ÙˆØ­Ø¯Ø§Øª Ø§Ù„Ù…Ø§Ù„Ùƒ",
          empty: "Ù„Ø§ ØªÙˆØ¬Ø¯ ÙˆØ­Ø¯Ø§Øª Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ø§ Ø§Ù„Ù…Ø§Ù„Ùƒ.",
          items: (record.units || []).slice(0, 8).map((unit) => ({
            id: unit.id,
            section: "units",
            title: unit.unit_name || unit.unit_number || "ÙˆØ­Ø¯Ø©",
            subtitle: `${record.properties?.find((property) => property.id === unit.property_id)?.name_ar || unit.property?.name_ar || unit.property?.name || "Ø¨Ø¯ÙˆÙ† Ø¹Ù‚Ø§Ø±"} Â· ${formatLabel(unitStatusLabels, unit.status)}`,
          })),
        },
        {
          title: "Ø¢Ø®Ø± Ø§Ù„Ø­Ø¬ÙˆØ²Ø§Øª",
          empty:
            "Ù„Ø§ ØªÙˆØ¬Ø¯ Ø­Ø¬ÙˆØ²Ø§Øª Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡Ø°Ø§ Ø§Ù„Ù…Ø§Ù„Ùƒ.",
          items: (record.reservations || []).slice(0, 6).map((reservation) => ({
            id: reservation.id,
            section: "reservations",
            title: reservation.guest_name || "Ø¶ÙŠÙ",
            subtitle: `${reservation.unit?.unit_name || reservation.unit?.unit_number || "ÙˆØ­Ø¯Ø©"} Â· ${formatDateOnly(reservation.check_in_date)}`,
          })),
        },
      ];
    default:
      return [];
  }
});

function cardTitle(section, item) {
  switch (section) {
    case "housekeeping":
      return formatLabel(
        taskTypeLabels,
        item.task_type,
        uiText("مهمة تنظيف", "Housekeeping task"),
      );
    case "maintenance":
      return displayText(
        item.title,
        uiText("تذكرة صيانة", "Maintenance ticket"),
      );
    case "channels":
      return formatLabel(
        bookingSourceLabels,
        item.source,
        uiText("مصدر غير محدد", "Unknown source"),
      );
    default:
      return (
        item.name_ar ||
        item.name ||
        item.unit_name ||
        item.guest_name ||
        (item.title ? displayText(item.title) : "") ||
        (item.channel ? displayText(item.channel) : "") ||
        uiText("غير متوفر", "Not available")
      );
  }
}

function cardSubtitle(section, item) {
  switch (section) {
    case "reservations":
      return [
        item.unit?.unit_name || item.unit?.unit_number,
        item.check_in_date,
        item.check_out_date,
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "housekeeping":
      return [
        item.unit?.unit_name || item.unit?.unit_number,
        formatLabel(taskTypeLabels, item.task_type),
      ]
        .filter(Boolean)
        .join(" Â· ");
    case "maintenance":
      return [
        item.unit?.unit_name || item.unit?.unit_number,
        displayText(item.title),
      ]
        .filter(Boolean)
        .join(" Â· ");
    default:
      return item.address || item.email || "";
  }
}

function cardStatus(section, item) {
  switch (section) {
    case "reservations":
      return formatLabel(reservationStatusLabels, item.status);
    case "housekeeping":
      return `${formatLabel(housekeepingStatusLabels, item.status)} Â· ${formatLabel(priorityLabels, item.priority)}`;
    case "maintenance":
      return `${formatLabel(maintenanceStatusLabels, item.status)} Â· ${formatLabel(priorityLabels, item.priority)}`;
    default:
      return item.status || item.priority || item.direction || "Ù†Ø´Ø·";
  }
}

function cardStatusLabel(section, item) {
  switch (section) {
    case "reservations":
      return formatLabel(reservationStatusLabels, item.status);
    case "housekeeping":
      return `${formatLabel(housekeepingStatusLabels, item.status)} · ${formatLabel(priorityLabels, item.priority)}`;
    case "maintenance":
      return `${formatLabel(maintenanceStatusLabels, item.status)} · ${formatLabel(priorityLabels, item.priority)}`;
    case "messages":
      return formatLabel(
        messageDirectionLabels,
        item.direction,
        uiText("نشط", "Active"),
      );
    case "channels":
      return `${Number(item.total || 0)} ${uiText("حجز", "bookings")}`;
    default:
      return formatLabel(
        {},
        item.status || item.priority || item.direction,
        uiText("نشط", "Active"),
      );
  }
}

const sectionFilters = reactive({
  properties: { query: "", filter: "all", sort: "name_asc" },
  units: { query: "", filter: "all", sort: "property_asc" },
  reservations: { query: "", filter: "all", sort: "check_in_desc" },
  messages: { query: "", filter: "all", sort: "latest" },
  housekeeping: { query: "", filter: "all", sort: "scheduled_desc" },
  maintenance: { query: "", filter: "all", sort: "priority_desc" },
  owners: { query: "", filter: "all", sort: "name_asc" },
  channels: { query: "", filter: "all", sort: "total_desc" },
});

function normalizeSearch(value) {
  return String(value || "")
    .toLocaleLowerCase(systemLanguage.value)
    .trim();
}

function matchesSearch(query, ...values) {
  const needle = normalizeSearch(query);
  if (!needle) return true;
  return values.some((value) => normalizeSearch(value).includes(needle));
}

function compareText(first, second) {
  return String(first || "").localeCompare(
    String(second || ""),
    systemLanguage.value,
    {
      numeric: true,
      sensitivity: "base",
    },
  );
}

function numericValue(value) {
  return Number(value || 0);
}

function timestampValue(value) {
  if (!value) return 0;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();
}

function priorityValue(value) {
  return (
    {
      low: 1,
      medium: 2,
      high: 3,
      urgent: 4,
      critical: 5,
    }[value] || 0
  );
}

const filteredProperties = computed(() => {
  const { query, filter, sort } = sectionFilters.properties;

  return [...resources.properties]
    .filter((property) => {
      const matchesStatus = filter === "all" || property.status === filter;
      const matchesText = matchesSearch(
        query,
        property.name_ar,
        property.name,
        property.address,
        property.city,
        property.property_type,
        property.owner?.full_name,
      );
      return matchesStatus && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "city_asc":
          return compareText(first.city, second.city);
        case "units_desc":
          return (
            numericValue(second.total_units) - numericValue(first.total_units)
          );
        case "latest":
          return numericValue(second.id) - numericValue(first.id);
        case "name_asc":
        default:
          return compareText(
            first.name_ar || first.name,
            second.name_ar || second.name,
          );
      }
    });
});

const filteredUnits = computed(() => {
  const { query, filter, sort } = sectionFilters.units;

  return [...resources.units]
    .filter((unit) => {
      const matchesStatus = filter === "all" || unit.status === filter;
      const matchesText = matchesSearch(
        query,
        unit.unit_name,
        unit.unit_number,
        unit.unit_type,
        unit.property?.name_ar,
        unit.property?.name,
        unit.owner?.full_name,
      );
      return matchesStatus && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "price_desc":
          return (
            numericValue(second.base_price) - numericValue(first.base_price)
          );
        case "latest":
          return numericValue(second.id) - numericValue(first.id);
        case "status_asc":
          return compareText(
            formatLabel(unitStatusLabels, first.status),
            formatLabel(unitStatusLabels, second.status),
          );
        case "property_asc":
        default:
          return compareText(
            first.property?.name_ar || first.property?.name,
            second.property?.name_ar || second.property?.name,
          );
      }
    });
});

const filteredReservations = computed(() => {
  const { query, filter, sort } = sectionFilters.reservations;

  return [...resources.reservations]
    .filter((reservation) => {
      const matchesStatus = filter === "all" || reservation.status === filter;
      const matchesText = matchesSearch(
        query,
        reservation.guest_name,
        reservation.guest_email,
        reservation.guest_phone,
        reservation.unit?.unit_name,
        reservation.unit?.unit_number,
        reservation.unit?.property?.name_ar,
        reservation.unit?.property?.name,
      );
      return matchesStatus && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "check_in_asc":
          return (
            timestampValue(first.check_in_date) -
            timestampValue(second.check_in_date)
          );
        case "guest_asc":
          return compareText(first.guest_name, second.guest_name);
        case "latest":
          return numericValue(second.id) - numericValue(first.id);
        case "check_in_desc":
        default:
          return (
            timestampValue(second.check_in_date) -
            timestampValue(first.check_in_date)
          );
      }
    });
});

const filteredMessages = computed(() => {
  const { query, filter, sort } = sectionFilters.messages;

  return [...resources.messages]
    .filter((message) => {
      const matchesDirection = filter === "all" || message.direction === filter;
      const matchesText = matchesSearch(
        query,
        message.guest_name,
        message.guest_email,
        message.channel,
        message.direction,
        message.message_content,
      );
      return matchesDirection && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "guest_asc":
          return compareText(first.guest_name, second.guest_name);
        case "channel_asc":
          return compareText(first.channel, second.channel);
        case "latest":
        default:
          return (
            timestampValue(second.created_at) -
              timestampValue(first.created_at) ||
            numericValue(second.id) - numericValue(first.id)
          );
      }
    });
});

const filteredHousekeeping = computed(() => {
  const { query, filter, sort } = sectionFilters.housekeeping;

  return [...resources.housekeeping]
    .filter((task) => {
      const matchesStatus = filter === "all" || task.status === filter;
      const matchesText = matchesSearch(
        query,
        task.task_type,
        task.notes,
        task.unit?.unit_name,
        task.unit?.unit_number,
        task.reservation?.guest_name,
      );
      return matchesStatus && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "scheduled_asc":
          return (
            timestampValue(first.scheduled_date) -
            timestampValue(second.scheduled_date)
          );
        case "priority_desc":
          return priorityValue(second.priority) - priorityValue(first.priority);
        case "latest":
          return numericValue(second.id) - numericValue(first.id);
        case "scheduled_desc":
        default:
          return (
            timestampValue(second.scheduled_date) -
            timestampValue(first.scheduled_date)
          );
      }
    });
});

const filteredMaintenance = computed(() => {
  const { query, filter, sort } = sectionFilters.maintenance;

  return [...resources.maintenance]
    .filter((ticket) => {
      const matchesStatus = filter === "all" || ticket.status === filter;
      const matchesText = matchesSearch(
        query,
        ticket.title,
        ticket.description,
        ticket.category,
        ticket.unit?.unit_name,
        ticket.unit?.unit_number,
        ticket.unit?.property?.name_ar,
        ticket.unit?.property?.name,
      );
      return matchesStatus && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "latest":
          return (
            timestampValue(second.created_at) -
              timestampValue(first.created_at) ||
            numericValue(second.id) - numericValue(first.id)
          );
        case "unit_asc":
          return compareText(
            first.unit?.unit_name || first.unit?.unit_number,
            second.unit?.unit_name || second.unit?.unit_number,
          );
        case "title_asc":
          return compareText(first.title, second.title);
        case "priority_desc":
        default:
          return priorityValue(second.priority) - priorityValue(first.priority);
      }
    });
});

const filteredOwners = computed(() => {
  const { query, filter, sort } = sectionFilters.owners;

  return [...dashboardStats.owners]
    .filter((owner) => {
      const propertiesCount = numericValue(owner.owned_properties_count);
      const unitsCount = numericValue(owner.owned_units_count);
      const matchesLink =
        filter === "all" ||
        (filter === "with_properties" && propertiesCount > 0) ||
        (filter === "with_units" && unitsCount > 0) ||
        (filter === "without_links" &&
          propertiesCount === 0 &&
          unitsCount === 0);
      const matchesText = matchesSearch(
        query,
        owner.full_name,
        owner.email,
        owner.company_name,
      );
      return matchesLink && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "units_desc":
          return (
            numericValue(second.owned_units_count) -
            numericValue(first.owned_units_count)
          );
        case "properties_desc":
          return (
            numericValue(second.owned_properties_count) -
            numericValue(first.owned_properties_count)
          );
        case "latest":
          return numericValue(second.id) - numericValue(first.id);
        case "name_asc":
        default:
          return compareText(first.full_name, second.full_name);
      }
    });
});

const filteredChannels = computed(() => {
  const { query, filter, sort } = sectionFilters.channels;

  return [...dashboardStats.booking_sources]
    .filter((item) => {
      const matchesSource = filter === "all" || item.source === filter;
      const matchesText = matchesSearch(
        query,
        bookingSourceLabels[item.source] || item.source,
        item.source,
      );
      return matchesSource && matchesText;
    })
    .sort((first, second) => {
      switch (sort) {
        case "source_asc":
          return compareText(
            bookingSourceLabels[first.source] || first.source,
            bookingSourceLabels[second.source] || second.source,
          );
        case "total_asc":
          return numericValue(first.total) - numericValue(second.total);
        case "total_desc":
        default:
          return numericValue(second.total) - numericValue(first.total);
      }
    });
});

const filteredCollections = computed(() => ({
  properties: filteredProperties.value,
  units: filteredUnits.value,
  reservations: filteredReservations.value,
  messages: filteredMessages.value,
  housekeeping: filteredHousekeeping.value,
  maintenance: filteredMaintenance.value,
  owners: filteredOwners.value,
  channels: filteredChannels.value,
}));

const rawCollections = computed(() => ({
  properties: resources.properties,
  units: resources.units,
  reservations: resources.reservations,
  messages: resources.messages,
  housekeeping: resources.housekeeping,
  maintenance: resources.maintenance,
  owners: dashboardStats.owners,
  channels: dashboardStats.booking_sources,
}));

const activeFilterConfig = computed(() => {
  switch (activeTab.value) {
    case "properties":
      return {
        filterLabel: "الحالة",
        defaultSort: "name_asc",
        filterOptions: [
          { value: "all", label: "كل الحالات" },
          { value: "active", label: "نشط" },
          { value: "inactive", label: "غير نشط" },
          { value: "maintenance", label: "صيانة" },
        ],
        sortOptions: [
          { value: "name_asc", label: "الاسم" },
          { value: "city_asc", label: "المدينة" },
          { value: "units_desc", label: "الأكثر وحدات" },
          { value: "latest", label: "الأحدث" },
        ],
      };
    case "units":
      return {
        filterLabel: "الحالة",
        defaultSort: "property_asc",
        filterOptions: [
          { value: "all", label: "كل الحالات" },
          { value: "available", label: "متاحة" },
          { value: "occupied", label: "مشغولة" },
          { value: "cleaning", label: "تنظيف" },
          { value: "maintenance", label: "صيانة" },
          { value: "blocked", label: "محجوبة" },
        ],
        sortOptions: [
          { value: "property_asc", label: "العقار" },
          { value: "price_desc", label: "الأعلى سعراً" },
          { value: "status_asc", label: "الحالة" },
          { value: "latest", label: "الأحدث" },
        ],
      };
    case "reservations":
      return {
        filterLabel: "الحالة",
        defaultSort: "check_in_desc",
        filterOptions: [
          { value: "all", label: "كل الحالات" },
          ...Object.entries(reservationStatusLabels).map(([value, label]) => ({
            value,
            label,
          })),
        ],
        sortOptions: [
          { value: "check_in_desc", label: "الأقرب وصولاً" },
          { value: "check_in_asc", label: "الأقدم وصولاً" },
          { value: "guest_asc", label: "اسم الضيف" },
          { value: "latest", label: "الأحدث" },
        ],
      };
    case "messages":
      return {
        filterLabel: "الاتجاه",
        defaultSort: "latest",
        filterOptions: [
          { value: "all", label: "كل الرسائل" },
          { value: "incoming", label: "واردة" },
          { value: "outgoing", label: "صادرة" },
        ],
        sortOptions: [
          { value: "latest", label: "الأحدث" },
          { value: "guest_asc", label: "اسم الضيف" },
          { value: "channel_asc", label: "القناة" },
        ],
      };
    case "housekeeping":
      return {
        filterLabel: "الحالة",
        defaultSort: "scheduled_desc",
        filterOptions: [
          { value: "all", label: "كل المهام" },
          ...Object.entries(housekeepingStatusLabels).map(([value, label]) => ({
            value,
            label,
          })),
        ],
        sortOptions: [
          { value: "scheduled_desc", label: "الأقرب موعداً" },
          { value: "scheduled_asc", label: "الأقدم موعداً" },
          { value: "priority_desc", label: "الأعلى أولوية" },
          { value: "latest", label: "الأحدث" },
        ],
      };
    case "maintenance":
      return {
        filterLabel: "الحالة",
        defaultSort: "priority_desc",
        filterOptions: [
          { value: "all", label: "كل التذاكر" },
          ...Object.entries(maintenanceStatusLabels).map(([value, label]) => ({
            value,
            label,
          })),
        ],
        sortOptions: [
          { value: "priority_desc", label: "الأعلى أولوية" },
          { value: "latest", label: "الأحدث" },
          { value: "unit_asc", label: "الوحدة" },
          { value: "title_asc", label: "العنوان" },
        ],
      };
    case "owners":
      return {
        filterLabel: "الارتباط",
        defaultSort: "name_asc",
        filterOptions: [
          { value: "all", label: "كل الملاك" },
          { value: "with_properties", label: "لديهم عقارات" },
          { value: "with_units", label: "لديهم وحدات" },
          { value: "without_links", label: "بدون ارتباطات" },
        ],
        sortOptions: [
          { value: "name_asc", label: "الاسم" },
          { value: "properties_desc", label: "الأكثر عقارات" },
          { value: "units_desc", label: "الأكثر وحدات" },
          { value: "latest", label: "الأحدث" },
        ],
      };
    case "channels":
      return {
        filterLabel: "المصدر",
        defaultSort: "total_desc",
        filterOptions: [
          { value: "all", label: "كل المصادر" },
          ...dashboardStats.booking_sources.map((item) => ({
            value: item.source,
            label: bookingSourceLabels[item.source] || item.source,
          })),
        ],
        sortOptions: [
          { value: "total_desc", label: "الأعلى حجوزات" },
          { value: "total_asc", label: "الأقل حجوزات" },
          { value: "source_asc", label: "اسم المصدر" },
        ],
      };
    default:
      return null;
  }
});

const currentSectionQuery = computed({
  get() {
    return sectionFilters[activeTab.value]?.query || "";
  },
  set(value) {
    if (sectionFilters[activeTab.value]) {
      sectionFilters[activeTab.value].query = value;
    }
  },
});

const activeFilteredItems = computed(
  () => filteredCollections.value[activeTab.value] || [],
);
const activeRawItems = computed(
  () => rawCollections.value[activeTab.value] || [],
);
const activeFiltersDirty = computed(() => {
  const config = activeFilterConfig.value;
  const filters = sectionFilters[activeTab.value];
  if (!config || !filters) return false;
  return (
    filters.query.trim() !== "" ||
    filters.filter !== "all" ||
    filters.sort !== config.defaultSort
  );
});
const activeFilterSummary = computed(
  () =>
    `${activeFilteredItems.value.length} من ${activeRawItems.value.length} سجل`,
);
const activeEmptyState = computed(() =>
  activeFiltersDirty.value
    ? {
        title: "لا توجد نتائج مطابقة",
        description:
          "جرّب تغيير عبارة البحث أو الفلاتر الحالية، أو أعد الضبط لعرض كل السجلات.",
      }
    : {
        title: `لا توجد ${pageTitle.value} بعد`,
        description:
          "ستظهر السجلات هنا بعد إضافتها أو عند توفر صلاحية العرض على حسابك.",
      },
);
const headerSearchPlaceholder = computed(() =>
  activeFilterConfig.value
    ? `بحث في ${pageTitle.value}`
    : "البحث متاح داخل الشاشات التشغيلية",
);

const pageSizeBySection = {
  properties: 6,
  units: 8,
  reservations: 10,
  messages: 10,
  housekeeping: 10,
  maintenance: 10,
  owners: 8,
  channels: 8,
};

const paginationState = reactive({
  properties: 1,
  units: 1,
  reservations: 1,
  messages: 1,
  housekeeping: 1,
  maintenance: 1,
  owners: 1,
  channels: 1,
});

function buildPaginationPages(currentPage, totalPages) {
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

const paginatedCollections = computed(() =>
  Object.fromEntries(
    Object.entries(filteredCollections.value).map(([section, items]) => {
      const pageSize = pageSizeBySection[section] || Math.max(items.length, 1);
      const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
      const currentPage = Math.min(paginationState[section] || 1, totalPages);
      const startIndex = (currentPage - 1) * pageSize;
      return [section, items.slice(startIndex, startIndex + pageSize)];
    }),
  ),
);

const paginatedProperties = computed(
  () => paginatedCollections.value.properties || [],
);
const paginatedUnits = computed(() => paginatedCollections.value.units || []);
const paginatedChannels = computed(
  () => paginatedCollections.value.channels || [],
);
const paginatedOwners = computed(() => paginatedCollections.value.owners || []);
const paginatedActiveItems = computed(
  () => paginatedCollections.value[activeTab.value] || [],
);

const activePagination = computed(() => {
  const pageSize = pageSizeBySection[activeTab.value];
  if (!pageSize) return null;

  const totalItems = activeFilteredItems.value.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(
    paginationState[activeTab.value] || 1,
    totalPages,
  );
  const startItem = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  return {
    currentPage,
    totalItems,
    totalPages,
    startItem,
    endItem,
    visible: totalItems > pageSize,
    pages: buildPaginationPages(currentPage, totalPages),
  };
});

function resetActiveFilters() {
  const config = activeFilterConfig.value;
  const filters = sectionFilters[activeTab.value];
  if (!config || !filters) return;

  filters.query = "";
  filters.filter = "all";
  filters.sort = config.defaultSort;
  if (paginationState[activeTab.value]) paginationState[activeTab.value] = 1;
}

function goToPage(page) {
  const pagination = activePagination.value;
  if (!pagination) return;
  paginationState[activeTab.value] = Math.min(
    Math.max(page, 1),
    pagination.totalPages,
  );
}

const activeReservationStates = ["pending", "confirmed", "checked_in"];
const reportStamp = computed(() =>
  formatDate(new Date(), { day: "numeric", month: "long", year: "numeric" }),
);
const reportSummaryCards = computed(() => [
  {
    title: "الإيراد المحصل",
    value: formatMoney(dashboardStats.finance.paid_revenue),
    note: `${dashboardStats.kpis.reservations_count} حجز`,
  },
  {
    title: "الإشغال الحالي",
    value: `${dashboardStats.kpis.occupancy_rate}%`,
    note: `${dashboardStats.unit_statuses.occupied || 0} وحدة مشغولة`,
  },
  {
    title: "المهام المفتوحة",
    value: `${resources.housekeeping.filter((item) => item.status !== "completed" && item.status !== "verified").length + resources.maintenance.filter((item) => item.status !== "completed" && item.status !== "closed").length}`,
    note: "تنظيف وصيانة تحتاج متابعة",
  },
  {
    title: "الإيراد غير المحصل",
    value: formatMoney(dashboardStats.finance.unpaid_revenue),
    note: `رسوم الخدمة ${formatMoney(dashboardStats.finance.service_fees)}`,
  },
]);

const reportRevenueChartData = computed(() => ({
  labels: dashboardStats.monthly_revenue.map((item) => item.label),
  datasets: [
    {
      label: "الإيراد الشهري",
      data: dashboardStats.monthly_revenue.map((item) =>
        Number(item.total || 0),
      ),
      borderColor: "#143642",
      backgroundColor: "rgba(20, 54, 66, 0.16)",
      fill: true,
      tension: 0.35,
      pointBackgroundColor: "#143642",
      pointBorderColor: "#fff",
      pointBorderWidth: 2,
    },
  ],
}));

const reportBookingSourcesData = computed(() => ({
  labels: dashboardStats.booking_sources.map(
    (item) => bookingSourceLabels[item.source] || item.source,
  ),
  datasets: [
    {
      label: "الحجوزات",
      data: dashboardStats.booking_sources.map((item) =>
        Number(item.total || 0),
      ),
      backgroundColor: [
        "#143642",
        "#2cb67d",
        "#f4a261",
        "#7cc6d9",
        "#e76f51",
        "#94a3b8",
      ],
      borderRadius: 12,
      maxBarThickness: 36,
    },
  ],
}));

const reportUnitStatusData = computed(() => ({
  labels: ["متاحة", "مشغولة", "تنظيف", "صيانة", "محجوبة"],
  datasets: [
    {
      data: [
        Number(dashboardStats.unit_statuses.available || 0),
        Number(dashboardStats.unit_statuses.occupied || 0),
        Number(dashboardStats.unit_statuses.cleaning || 0),
        Number(dashboardStats.unit_statuses.maintenance || 0),
        Number(dashboardStats.unit_statuses.blocked || 0),
      ],
      backgroundColor: ["#2cb67d", "#e76f51", "#7cc6d9", "#f4a261", "#94a3b8"],
      borderWidth: 0,
    },
  ],
}));

const reportChartCommonOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: {
        usePointStyle: true,
        boxWidth: 10,
      },
    },
  },
};

const reportLineChartOptions = {
  ...reportChartCommonOptions,
  plugins: {
    ...reportChartCommonOptions.plugins,
    legend: {
      display: false,
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        callback(value) {
          return Number(value).toLocaleString("en-US");
        },
      },
    },
  },
};

const reportBarChartOptions = {
  ...reportChartCommonOptions,
  plugins: {
    ...reportChartCommonOptions.plugins,
    legend: {
      display: false,
    },
  },
  scales: {
    x: {
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        precision: 0,
      },
    },
  },
};

const reportDoughnutOptions = {
  ...reportChartCommonOptions,
  cutout: "68%",
};

const reportUpcomingReservations = computed(() =>
  [...resources.reservations]
    .filter((reservation) =>
      activeReservationStates.includes(reservation.status),
    )
    .sort(
      (first, second) =>
        timestampValue(first.check_in_date) -
        timestampValue(second.check_in_date),
    )
    .slice(0, 8),
);

const reportTaskAlerts = computed(() => {
  const housekeeping = resources.housekeeping.map((item) => ({
    id: `housekeeping-${item.id}`,
    title: formatLabel(taskTypeLabels, item.task_type, "مهمة تنظيف"),
    subtitle: item.unit?.unit_name || item.unit?.unit_number || "بدون وحدة",
    meta: formatDateOnly(item.scheduled_date),
    priority: item.priority,
    status: item.status,
    section: "housekeeping",
    sortValue: timestampValue(item.scheduled_date) || Number.MAX_SAFE_INTEGER,
  }));
  const maintenance = resources.maintenance.map((item) => ({
    id: `maintenance-${item.id}`,
    title: item.title || "تذكرة صيانة",
    subtitle: item.unit?.unit_name || item.unit?.unit_number || "بدون وحدة",
    meta: formatDateOnly(item.created_at || item.updated_at),
    priority: item.priority,
    status: item.status,
    section: "maintenance",
    sortValue:
      timestampValue(item.created_at || item.updated_at) ||
      Number.MAX_SAFE_INTEGER,
  }));

  return [...housekeeping, ...maintenance]
    .filter(
      (item) => !["completed", "verified", "closed"].includes(item.status),
    )
    .sort((first, second) => {
      const byPriority =
        priorityValue(second.priority) - priorityValue(first.priority);
      return byPriority || first.sortValue - second.sortValue;
    })
    .slice(0, 8);
});

const reportPropertyPerformance = computed(() =>
  resources.properties
    .map((property) => {
      const units = resources.units.filter(
        (unit) => unit.property_id === property.id,
      );
      const unitIds = units.map((unit) => unit.id);
      const reservations = resources.reservations.filter((reservation) =>
        unitIds.includes(reservation.unit_id),
      );
      const activeReservations = reservations.filter((reservation) =>
        activeReservationStates.includes(reservation.status),
      );
      const occupiedUnits = units.filter(
        (unit) => unit.status === "occupied",
      ).length;
      const occupancy = units.length
        ? Math.round((occupiedUnits / units.length) * 100)
        : 0;

      return {
        id: property.id,
        name: property.name_ar || property.name || "عقار بدون اسم",
        owner: property.owner?.full_name || "غير محدد",
        unitsCount: units.length || Number(property.total_units || 0),
        activeReservationsCount: activeReservations.length,
        occupancy,
      };
    })
    .sort(
      (first, second) =>
        second.occupancy - first.occupancy ||
        second.activeReservationsCount - first.activeReservationsCount,
    )
    .slice(0, 8),
);

const reportExportTables = computed(() => [
  {
    title: "الملخص التنفيذي",
    headers: ["المؤشر", "القيمة", "ملاحظة"],
    rows: reportSummaryCards.value.map((item) => [
      item.title,
      item.value,
      item.note,
    ]),
  },
  {
    title: "الإيرادات الشهرية",
    headers: ["الشهر", "الإيراد"],
    rows: dashboardStats.monthly_revenue.map((item) => [
      item.label,
      formatMoney(item.total),
    ]),
  },
  {
    title: "الحجوزات القادمة",
    headers: ["الضيف", "الوحدة", "الوصول", "المغادرة", "الحالة"],
    rows: reportUpcomingReservations.value.map((item) => [
      item.guest_name || "ضيف",
      item.unit?.unit_name || item.unit?.unit_number || "بدون وحدة",
      item.check_in_date || "-",
      item.check_out_date || "-",
      formatLabel(reservationStatusLabels, item.status),
    ]),
  },
  {
    title: "تنبيهات التشغيل",
    headers: ["النوع", "العنوان", "الوحدة", "التاريخ", "الأولوية", "الحالة"],
    rows: reportTaskAlerts.value.map((item) => [
      item.section === "housekeeping" ? "تنظيف" : "صيانة",
      item.title,
      item.subtitle,
      item.meta,
      formatLabel(priorityLabels, item.priority),
      item.section === "housekeeping"
        ? formatLabel(housekeepingStatusLabels, item.status)
        : formatLabel(maintenanceStatusLabels, item.status),
    ]),
  },
  {
    title: "أداء العقارات",
    headers: ["العقار", "المالك", "عدد الوحدات", "الحجوزات النشطة", "الإشغال"],
    rows: reportPropertyPerformance.value.map((item) => [
      item.name,
      item.owner,
      item.unitsCount,
      item.activeReservationsCount,
      `${item.occupancy}%`,
    ]),
  },
]);

function buildExportTableHtml(table) {
  const headerRow = table.headers.map((value) => `<th>${value}</th>`).join("");
  const bodyRows = table.rows.length
    ? table.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td>${cell ?? ""}</td>`).join("")}</tr>`,
        )
        .join("")
    : `<tr><td colspan="${table.headers.length}">لا توجد بيانات</td></tr>`;

  return `
    <section style="margin-bottom:24px;">
      <h2 style="margin:0 0 12px;font-size:18px;color:#143642;">${table.title}</h2>
      <table border="1" style="border-collapse:collapse;width:100%;text-align:right;font-family:Tahoma,Arial,sans-serif;">
        <thead style="background:#eef4f6;"><tr>${headerRow}</tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </section>
  `;
}

function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function exportReportsExcel() {
  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>تقارير تشغيلية</title>
      </head>
      <body dir="rtl" style="padding:24px;">
        <h1 style="font-family:Tahoma,Arial,sans-serif;color:#143642;">التقارير التشغيلية - ${reportStamp.value}</h1>
        ${reportExportTables.value.map(buildExportTableHtml).join("")}
      </body>
    </html>
  `;

  downloadBlob(
    `daryum-operational-report-${new Date().toISOString().slice(0, 10)}.xls`,
    `\ufeff${html}`,
    "application/vnd.ms-excel;charset=utf-8;",
  );
}

function exportReportsPdf() {
  const reportWindow = window.open("", "_blank", "width=1200,height=900");
  if (!reportWindow) {
    error.value = "تعذر فتح نافذة التصدير، تحقق من السماح بالنوافذ المنبثقة.";
    return;
  }

  reportWindow.document.write(`
    <html>
      <head>
        <meta charset="utf-8" />
        <title>التقارير التشغيلية</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 28px; color: #143642; direction: rtl; }
          h1 { margin-bottom: 8px; }
          p { color: #5f6f76; margin-bottom: 24px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 22px; }
          th, td { border: 1px solid #d5e1e6; padding: 10px; text-align: right; }
          th { background: #eef4f6; }
        </style>
      </head>
      <body>
        <h1>التقارير التشغيلية</h1>
        <p>تاريخ التقرير: ${reportStamp.value}</p>
        ${reportExportTables.value.map(buildExportTableHtml).join("")}
      </body>
    </html>
  `);
  reportWindow.document.close();
  reportWindow.focus();
  reportWindow.print();
}

const kpis = computed(() => [
  {
    label: "إجمالي الإيرادات",
    value: formatMoney(dashboardStats.kpis.total_revenue),
    change: `${dashboardStats.kpis.reservations_count} حجز`,
    icon: DollarSign,
    color: "primary",
    target: "finance",
  },
  {
    label: "معدل الإشغال",
    value: `${dashboardStats.kpis.occupancy_rate}%`,
    change: `${dashboardStats.kpis.units_count} وحدة`,
    icon: TrendingUp,
    color: "blue",
    target: "units",
  },
  {
    label: "متوسط السعر (ADR)",
    value: formatMoney(dashboardStats.kpis.average_daily_rate),
    change: `${dashboardStats.kpis.properties_count} عقار`,
    icon: Home,
    color: "green",
    target: "properties",
  },
  {
    label: "الإيراد لكل وحدة (RevPAR)",
    value: formatMoney(dashboardStats.kpis.revpar),
    change: `${dashboardStats.kpis.messages_count} رسالة`,
    icon: Users,
    color: "amber",
    target: "messages",
  },
]);

const endpointAccess = [
  {
    key: "properties",
    endpoint: "/properties",
    allowed: () => can("canViewProperties"),
  },
  { key: "units", endpoint: "/units", allowed: () => can("canViewUnits") },
  {
    key: "reservations",
    endpoint: "/reservations",
    allowed: () => can("canViewReservations"),
  },
  {
    key: "messages",
    endpoint: "/messages",
    allowed: () => can("canViewMessages"),
  },
  {
    key: "housekeeping",
    endpoint: "/housekeeping-tasks",
    allowed: () => can("canViewHousekeeping") || can("canViewOwnTasks"),
  },
  {
    key: "maintenance",
    endpoint: "/maintenance-tickets",
    allowed: () => can("canViewMaintenance") || can("canViewOwnTickets"),
  },
];

function list(payload) {
  return payload?.data?.data || payload?.data || [];
}

function fallbackTab() {
  return visibleMenuItems.value[0]?.id || "profile";
}

function syncTabFromRoute() {
  const section = route.params.section;
  const target = typeof section === "string" ? section : "overview";
  activeTab.value = visibleMenuItems.value.some((item) => item.id === target)
    ? target
    : fallbackTab();
}

async function loadAll() {
  loading.value = true;
  error.value = "";

  try {
    if (visibleMenuItems.value.length) {
      const dashboard = await http.get("/dashboard");
      Object.assign(dashboardStats.kpis, dashboard.data.data.kpis || {});
      Object.assign(
        dashboardStats.unit_statuses,
        dashboard.data.data.unit_statuses || {},
      );
      Object.assign(dashboardStats.finance, dashboard.data.data.finance || {});
      dashboardStats.monthly_revenue =
        dashboard.data.data.monthly_revenue || [];
      dashboardStats.booking_sources =
        dashboard.data.data.booking_sources || [];
      dashboardStats.recent_reservations =
        dashboard.data.data.recent_reservations || [];
      dashboardStats.today_operations = dashboard.data.data
        .today_operations || { housekeeping: [], maintenance: [] };
      dashboardStats.owners = dashboard.data.data.owners || [];
    }

    const requests = endpointAccess.filter((item) => item.allowed());
    endpointAccess.forEach((item) => {
      if (!item.allowed()) resources[item.key] = [];
    });

    const responses = await Promise.all(
      requests.map((item) => http.get(item.endpoint)),
    );
    requests.forEach((item, index) => {
      resources[item.key] = list(responses[index].data);
    });

    if (detailSection.value === "owners" && selectedDetail.value?.id) {
      const owner = dashboardStats.owners.find(
        (item) => item.id === selectedDetail.value.id,
      );
      if (owner) selectedDetail.value = buildOwnerDetail(owner);
    }

    syncPropertyOwnerDefaults();
    if (!unitForm.property_id && resources.properties[0])
      unitForm.property_id = resources.properties[0].id;
    syncUnitOwnerFromProperty();
    if (!reservationForm.unit_id && resources.units[0])
      reservationForm.unit_id = resources.units[0].id;
    if (!housekeepingForm.unit_id && resources.units[0])
      housekeepingForm.unit_id = resources.units[0].id;
    syncHousekeepingReservationFromUnit();
    if (!maintenanceForm.unit_id && resources.units[0])
      maintenanceForm.unit_id = resources.units[0].id;
  } catch (err) {
    error.value =
      err.response?.data?.message || "تعذر تحميل بيانات لوحة التشغيل";
  } finally {
    loading.value = false;
  }
}

async function createResource(name, endpoint, form, reset, permission) {
  if (!can(permission)) {
    error.value = "لا تملك صلاحية تنفيذ هذه العملية";
    return;
  }

  saving.value = name;
  error.value = "";

  try {
    await http.post(endpoint, form);
    reset();
    await loadAll();
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر حفظ ${name}`;
  } finally {
    saving.value = "";
  }
}

async function updateResource(name, endpoint, payload, reset, permission) {
  if (!can(permission)) {
    error.value = "لا تملك صلاحية تنفيذ هذه العملية";
    return;
  }

  saving.value = name;
  error.value = "";

  try {
    await http.put(endpoint, payload);
    reset();
    await loadAll();
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر تحديث ${name}`;
  } finally {
    saving.value = "";
  }
}

async function deleteResource(name, endpoint, permission) {
  if (!can(permission)) {
    error.value = "لا تملك صلاحية تنفيذ هذه العملية";
    return;
  }

  if (!window.confirm(`هل تريد حذف ${name}؟`)) return;

  deletingResource.value = endpoint;
  error.value = "";

  try {
    await http.delete(endpoint);
    await loadAll();
  } catch (err) {
    error.value = err.response?.data?.message || `تعذر حذف ${name}`;
  } finally {
    deletingResource.value = "";
  }
}

async function logout() {
  await auth.logout();
  router.push({ name: "home" });
}

function resetPasswordForm() {
  Object.assign(passwordForm, {
    current_password: "",
    password: "",
    password_confirmation: "",
  });
}

async function saveProfileSettings() {
  profileSuccess.value = "";
  profileError.value = "";

  try {
    const response = await auth.updateProfile({ ...profileForm });
    profileSuccess.value = response.message || "تم تحديث الملف الشخصي بنجاح";
    syncProfileForms();
  } catch {
    profileError.value = auth.error || "تعذر تحديث الملف الشخصي";
  }
}

async function savePasswordSettings() {
  passwordSuccess.value = "";
  passwordError.value = "";

  if (passwordForm.password !== passwordForm.password_confirmation) {
    passwordError.value = "كلمتا المرور غير متطابقتين";
    return;
  }

  try {
    const response = await auth.changePassword({ ...passwordForm });
    passwordSuccess.value = response.message || "تم تحديث كلمة المرور بنجاح";
    resetPasswordForm();
  } catch {
    passwordError.value = auth.error || "تعذر تحديث كلمة المرور";
  }
}

function goToTab(id) {
  if (!visibleMenuItems.value.some((item) => item.id === id))
    return Promise.resolve();
  activeTab.value = id;
  return router.push(
    id === "overview"
      ? { name: "dashboard" }
      : { name: "dashboard-section", params: { section: id } },
  );
}

async function openOverviewSection(...sections) {
  const target = sections.find((section) =>
    visibleMenuItems.value.some((item) => item.id === section),
  );
  if (!target) return;
  await goToTab(target);
}

async function openOverviewKpi(kpi) {
  await openOverviewSection(kpi.target, "reports", "overview");
}

async function openRevenueOverview() {
  await openOverviewSection("finance", "reservations", "reports");
}

async function openOccupancyOverview() {
  await openOverviewSection("units", "calendar", "reports");
}

async function openOperationsOverview() {
  await openOverviewSection("housekeeping", "maintenance", "overview");
}

async function triggerQuickAction(section) {
  if (!hasVisibleSection(section)) return;

  if (activeTab.value !== section) {
    await goToTab(section);
    await nextTick();
  }

  await handleAddNew();
}

async function handleAddNew() {
  error.value = "";

  switch (activeTab.value) {
    case "properties":
      resetProperty();
      break;
    case "units":
      resetUnit();
      break;
    case "reservations":
      resetReservation();
      break;
    case "messages":
      resetMessage();
      break;
    case "housekeeping":
      resetHousekeeping();
      break;
    case "maintenance":
      resetMaintenance();
      break;
    default:
      return;
  }

  await nextTick();

  const form = document.querySelector(".resource-page .next-form");
  const firstField = form?.querySelector("input, select, textarea");

  form?.scrollIntoView({ behavior: "smooth", block: "start" });
  firstField?.focus();
}

function resetProperty() {
  editingPropertyId.value = "";
  Object.assign(propertyForm, {
    owner_id: availableOwners.value[0]?.id || "",
    name: "",
    name_ar: "",
    address: "",
    city: "Riyadh",
    property_type: "apartment",
    total_units: 1,
    status: "active",
  });
}

function resetUnit() {
  editingUnitId.value = "";
  Object.assign(unitForm, {
    property_id: resources.properties[0]?.id || "",
    owner_id:
      resources.properties[0]?.owner_id ||
      resources.properties[0]?.owner?.id ||
      "",
    unit_number: "",
    unit_name: "",
    unit_type: "studio",
    base_price: 250,
    status: "available",
  });
}

function propertyPayload() {
  return {
    owner_id: propertyForm.owner_id || null,
    name: propertyForm.name,
    name_ar: propertyForm.name_ar || null,
    address: propertyForm.address,
    city: propertyForm.city,
    property_type: propertyForm.property_type,
    total_units: Number(propertyForm.total_units || 0),
    status: propertyForm.status,
  };
}

function unitPayload() {
  return {
    property_id: unitForm.property_id,
    owner_id: unitForm.owner_id || null,
    unit_number: unitForm.unit_number,
    unit_name: unitForm.unit_name || null,
    unit_type: unitForm.unit_type,
    base_price: Number(unitForm.base_price || 0),
    status: unitForm.status,
  };
}

function saveProperty() {
  if (editingPropertyId.value) {
    return updateResource(
      "العقار",
      `/properties/${editingPropertyId.value}`,
      propertyPayload(),
      resetProperty,
      "canManageProperties",
    );
  }

  return createResource(
    "العقار",
    "/properties",
    propertyPayload(),
    resetProperty,
    "canManageProperties",
  );
}

function saveUnit() {
  if (editingUnitId.value) {
    return updateResource(
      "الوحدة",
      `/units/${editingUnitId.value}`,
      unitPayload(),
      resetUnit,
      "canManageUnits",
    );
  }

  return createResource(
    "الوحدة",
    "/units",
    unitPayload(),
    resetUnit,
    "canManageUnits",
  );
}

function editProperty(property) {
  editingPropertyId.value = property.id;
  Object.assign(propertyForm, {
    owner_id: property.owner_id || property.owner?.id || "",
    name: property.name || "",
    name_ar: property.name_ar || "",
    address: property.address || "",
    city: property.city || "Riyadh",
    property_type: property.property_type || "apartment",
    total_units: property.total_units ?? 0,
    status: property.status || "active",
  });
}

function editUnit(unit) {
  editingUnitId.value = unit.id;
  Object.assign(unitForm, {
    property_id: unit.property_id || resources.properties[0]?.id || "",
    owner_id:
      unit.owner_id ||
      unit.owner?.id ||
      unit.property?.owner_id ||
      unit.property?.owner?.id ||
      "",
    unit_number: unit.unit_number || "",
    unit_name: unit.unit_name || "",
    unit_type: unit.unit_type || "studio",
    base_price: Number(unit.base_price || 0),
    status: unit.status || "available",
  });
}

function resetReservation() {
  Object.assign(reservationForm, {
    unit_id: resources.units[0]?.id || "",
    guest_name: "",
    guest_email: "",
    guest_phone: "",
    check_in_date: "",
    check_out_date: "",
    price_per_night: 250,
    status: "confirmed",
    payment_status: "unpaid",
  });
}

function resetMessage() {
  Object.assign(messageForm, {
    guest_name: "",
    guest_email: "",
    channel: "direct",
    direction: "incoming",
    message_content: "",
    requires_action: true,
  });
}

function resetHousekeeping() {
  Object.assign(housekeepingForm, {
    unit_id: resources.units[0]?.id || "",
    reservation_id:
      resources.reservations.find(
        (reservation) => reservation.unit_id === resources.units[0]?.id,
      )?.id || "",
    task_type: "checkout_cleaning",
    priority: "medium",
    status: "pending",
    scheduled_date: "",
    notes: "",
  });
}

function resetMaintenance() {
  Object.assign(maintenanceForm, {
    unit_id: resources.units[0]?.id || "",
    title: "",
    description: "",
    category: "other",
    priority: "medium",
    status: "open",
  });
}

watch(() => route.params.section, syncTabFromRoute);
watch(visibleMenuItems, syncTabFromRoute);
watch(() => auth.user, syncProfileForms, { immediate: true });
watch(() => unitForm.property_id, syncUnitOwnerFromProperty);
watch(() => housekeepingForm.unit_id, syncHousekeepingReservationFromUnit);
watch(
  () =>
    `${activeTab.value}:${currentSectionQuery.value}:${sectionFilters[activeTab.value]?.filter || ""}:${sectionFilters[activeTab.value]?.sort || ""}`,
  () => {
    if (paginationState[activeTab.value]) paginationState[activeTab.value] = 1;
  },
);
watch(activeTab, () => {
  closeDetail();
  if (paginationState[activeTab.value]) paginationState[activeTab.value] = 1;
});

onMounted(async () => {
  if (!auth.user) {
    await auth.fetchMe();
  }
  syncTabFromRoute();
  syncProfileForms();
  await loadAll();
});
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
        <div class="profile-avatar gradient">
          {{ (auth.user?.full_name || "أ").charAt(0) }}
        </div>
        <div>
          <strong>{{ auth.user?.full_name || "أحمد الشمري" }}</strong>
          <span>{{ roleLabel }}</span>
        </div>
      </button>
    </aside>

    <section class="next-main">
      <header class="next-header glass">
        <div class="search-box">
          <Search :size="20" />
          <input
            v-model="currentSectionQuery"
            :placeholder="headerSearchPlaceholder"
            :disabled="!activeFilterConfig"
          />
        </div>
        <div class="header-actions">
          <button class="icon-button" type="button">
            <Bell :size="20" /><i></i>
          </button>
          <button class="user-menu" type="button">
            <div>
              <strong>{{ auth.user?.full_name || "أحمد الشمري" }}</strong>
              <span>{{ auth.user?.company_name || roleLabel }}</span>
            </div>
            <div class="profile-avatar gradient">
              {{ (auth.user?.full_name || "أ").charAt(0) }}
            </div>
          </button>
          <button class="icon-button danger" type="button" @click="logout">
            <LogOut :size="20" />
          </button>
        </div>
      </header>

      <section class="dashboard-content">
        <div v-if="showPageHeading" class="page-heading">
          <h1>{{ pageTitle }}</h1>
          <p>نظرة تشغيلية حسب صلاحيات حسابك داخل المنصة.</p>
        </div>

        <p v-if="error" class="next-error">{{ error }}</p>
        <div v-if="loading" class="glass loading-panel">
          جاري تحميل البيانات...
        </div>

        <template v-else>
          <section v-if="activeTab === 'overview'" class="space-stack">
            <section
              v-if="quickActions.length"
              class="quick-actions-shell glass"
            >
              <div class="quick-actions-head">
                <div>
                  <strong>إجراءات سريعة</strong>
                  <span>اختصارات مباشرة للمهام اليومية الأكثر استخدامًا</span>
                </div>
              </div>

              <div class="quick-actions-grid">
                <button
                  v-for="action in quickActions"
                  :key="action.id"
                  class="quick-action-card"
                  type="button"
                  @click="triggerQuickAction(action.tab)"
                >
                  <div class="quick-action-icon">
                    <component :is="action.icon" :size="20" />
                  </div>
                  <strong>{{ action.label }}</strong>
                  <span>{{ action.hint }}</span>
                </button>
              </div>
            </section>

            <div class="kpi-grid">
              <article
                v-for="kpi in kpis"
                :key="kpi.label"
                class="kpi-card glass is-clickable"
                role="button"
                tabindex="0"
                @click="openOverviewKpi(kpi)"
                @keydown.enter.prevent="openOverviewKpi(kpi)"
                @keydown.space.prevent="openOverviewKpi(kpi)"
              >
                <div class="kpi-top">
                  <div class="kpi-icon" :class="kpi.color">
                    <component :is="kpi.icon" :size="24" />
                  </div>
                  <span>{{ kpi.change }}</span>
                </div>
                <strong>{{ kpi.value }}</strong>
                <p>{{ kpi.label }}</p>
              </article>

              <nav
                v-if="false"
                class="pagination-shell glass"
                aria-label="Resource pagination"
              >
                <div class="pagination-summary">
                  عرض {{ activePagination.startItem }} -
                  {{ activePagination.endItem }} من
                  {{ activePagination.totalItems }}
                </div>
                <div class="pagination-controls">
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="activePagination.currentPage === 1"
                    @click="goToPage(activePagination.currentPage - 1)"
                  >
                    السابق
                  </button>
                  <button
                    v-for="page in activePagination.pages"
                    :key="`${activeTab}-page-${page}`"
                    class="pagination-btn"
                    :class="{ active: activePagination.currentPage === page }"
                    type="button"
                    @click="goToPage(page)"
                  >
                    {{ page }}
                  </button>
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="
                      activePagination.currentPage ===
                      activePagination.totalPages
                    "
                    @click="goToPage(activePagination.currentPage + 1)"
                  >
                    التالي
                  </button>
                </div>
              </nav>

              <section v-if="false" class="detail-shell glass">
                <div class="detail-shell-head">
                  <div>
                    <strong>Ù„ÙˆØ­Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„</strong>
                    <span
                      >Ø¹Ø±Ø¶ Ù…ÙˆØ­Ø¯ Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù†ØµØ± Ø§Ù„Ù…Ø­Ø¯Ø¯
                      ÙˆØ§Ù„Ø¹Ù„Ø§Ù‚Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡.</span
                    >
                  </div>
                  <button
                    v-if="detailRecord || detailError"
                    class="btn ghost detail-close-btn"
                    type="button"
                    @click="closeDetail"
                  >
                    Ø¥ØºÙ„Ø§Ù‚
                  </button>
                </div>

                <div v-if="detailLoading" class="detail-empty-state">
                  Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªÙØ§ØµÙŠÙ„...
                </div>

                <div v-else-if="detailError" class="detail-empty-state error">
                  {{ detailError }}
                </div>

                <div v-else-if="detailRecord" class="detail-layout">
                  <article class="detail-panel detail-summary-panel">
                    <div class="detail-summary-head">
                      <div>
                        <strong>{{ detailTitle }}</strong>
                        <span v-if="detailSubtitle">{{ detailSubtitle }}</span>
                      </div>

                      <div class="detail-badge-list">
                        <span
                          v-for="badge in detailBadges"
                          :key="badge"
                          class="detail-badge"
                          >{{ badge }}</span
                        >
                      </div>
                    </div>

                    <div class="detail-facts-grid">
                      <div
                        v-for="fact in detailFacts"
                        :key="fact.label"
                        class="detail-fact-card"
                      >
                        <span>{{ fact.label }}</span>
                        <strong>{{ fact.value }}</strong>
                      </div>
                    </div>
                  </article>

                  <article v-if="detailMetrics.length" class="detail-panel">
                    <div class="detail-panel-head">
                      <strong>Ù…Ø¤Ø´Ø±Ø§Øª Ø³Ø±ÙŠØ¹Ø©</strong>
                    </div>

                    <div class="detail-metrics-grid">
                      <div
                        v-for="metric in detailMetrics"
                        :key="metric.label"
                        class="detail-metric-card"
                      >
                        <span>{{ metric.label }}</span>
                        <strong>{{ metric.value }}</strong>
                      </div>
                    </div>
                  </article>

                  <article
                    v-for="note in detailNotes"
                    :key="note.title"
                    class="detail-panel"
                  >
                    <div class="detail-panel-head">
                      <strong>{{ note.title }}</strong>
                    </div>
                    <p class="detail-note-body">{{ note.body }}</p>
                  </article>

                  <article
                    v-for="group in detailRelatedSections"
                    :key="group.title"
                    class="detail-panel"
                  >
                    <div class="detail-panel-head">
                      <strong>{{ group.title }}</strong>
                    </div>

                    <div v-if="group.items.length" class="detail-related-list">
                      <button
                        v-for="linkedItem in group.items"
                        :key="`${group.title}-${linkedItem.id}`"
                        class="detail-related-item"
                        type="button"
                        :disabled="
                          !linkedItem.section ||
                          !hasVisibleSection(linkedItem.section)
                        "
                        @click="
                          linkedItem.section &&
                          openLinkedDetail(linkedItem.section, linkedItem.id)
                        "
                      >
                        <strong>{{ linkedItem.title }}</strong>
                        <span>{{ linkedItem.subtitle }}</span>
                      </button>
                    </div>

                    <div v-else class="detail-empty-inline">
                      {{ group.empty }}
                    </div>
                  </article>
                </div>

                <div v-else class="detail-empty-state">
                  {{ detailPrompt }}
                </div>
              </section>
            </div>

            <div class="charts-grid">
              <article
                class="chart-panel glass is-clickable"
                role="button"
                tabindex="0"
                @click="openRevenueOverview"
                @keydown.enter.prevent="openRevenueOverview"
                @keydown.space.prevent="openRevenueOverview"
              >
                <div class="panel-head">
                  <div>
                    <h3>الإيرادات الشهرية</h3>
                    <p>نمو مستمر خلال 6 أشهر</p>
                  </div>
                  <span class="positive">+47%</span>
                </div>
                <div class="revenue-bars">
                  <div
                    v-for="item in dashboardStats.monthly_revenue"
                    :key="item.label"
                  >
                    <i :style="{ height: barHeight(item.total) }"></i>
                    <small>{{ item.label }}</small>
                  </div>
                </div>
              </article>

              <article
                class="chart-panel glass is-clickable"
                role="button"
                tabindex="0"
                @click="openOccupancyOverview"
                @keydown.enter.prevent="openOccupancyOverview"
                @keydown.space.prevent="openOccupancyOverview"
              >
                <div class="panel-head">
                  <div>
                    <h3>معدل الإشغال</h3>
                    <p>توزيع حالة الوحدات</p>
                  </div>
                  <span class="positive"
                    >{{ dashboardStats.kpis.occupancy_rate }}%</span
                  >
                </div>
                <div class="occupancy-ring">
                  <strong>{{ dashboardStats.kpis.units_count }}</strong>
                  <span>وحدة</span>
                </div>
                <div class="legend-row">
                  <span
                    ><i class="available"></i> متاحة
                    {{ dashboardStats.unit_statuses.available }}</span
                  >
                  <span
                    ><i class="occupied"></i> مشغولة
                    {{ dashboardStats.unit_statuses.occupied }}</span
                  >
                  <span
                    ><i class="maintenance"></i> صيانة
                    {{ dashboardStats.unit_statuses.maintenance }}</span
                  >
                </div>
              </article>
            </div>

            <div class="activity-grid">
              <article
                v-if="can('canViewReservations')"
                class="chart-panel glass is-clickable"
                role="button"
                tabindex="0"
                @click="openOverviewSection('reservations', 'overview')"
                @keydown.enter.prevent="
                  openOverviewSection('reservations', 'overview')
                "
                @keydown.space.prevent="
                  openOverviewSection('reservations', 'overview')
                "
              >
                <h3>آخر الحجوزات</h3>
                <div class="mini-list">
                  <button
                    v-for="item in dashboardStats.recent_reservations"
                    :key="item.id"
                    class="overview-list-button"
                    type="button"
                    @click.stop="openLinkedDetail('reservations', item.id)"
                  >
                    <strong>{{ item.guest_name }}</strong>
                    <span
                      >{{ item.check_in_date }} ·
                      {{
                        formatLabel(reservationStatusLabels, item.status)
                      }}</span
                    >
                  </button>
                  <div v-if="!dashboardStats.recent_reservations.length">
                    <strong>لا توجد حجوزات بعد</strong
                    ><span>ستظهر الحجوزات المسجلة في قاعدة البيانات هنا</span>
                  </div>
                </div>
              </article>

              <article
                v-if="
                  can('canViewHousekeeping') ||
                  can('canViewOwnTasks') ||
                  can('canViewMaintenance') ||
                  can('canViewOwnTickets')
                "
                class="chart-panel glass is-clickable"
                role="button"
                tabindex="0"
                @click="openOperationsOverview"
                @keydown.enter.prevent="openOperationsOverview"
                @keydown.space.prevent="openOperationsOverview"
              >
                <h3>عمليات اليوم</h3>
                <div class="mini-list">
                  <button
                    v-for="item in dashboardStats.today_operations.housekeeping"
                    :key="`housekeeping-${item.id}`"
                    class="overview-list-button"
                    type="button"
                    @click.stop="openLinkedDetail('housekeeping', item.id)"
                  >
                    <strong>{{
                      formatLabel(
                        taskTypeLabels,
                        item.task_type,
                        uiText("مهمة تنظيف", "Housekeeping task"),
                      )
                    }}</strong>
                    <span
                      >{{ formatLabel(priorityLabels, item.priority) }} ·
                      {{
                        formatLabel(housekeepingStatusLabels, item.status)
                      }}</span
                    >
                  </button>
                  <button
                    v-for="item in dashboardStats.today_operations.maintenance"
                    :key="`maintenance-${item.id}`"
                    class="overview-list-button"
                    type="button"
                    @click.stop="openLinkedDetail('maintenance', item.id)"
                  >
                    <strong>{{
                      displayText(
                        item.title,
                        uiText("تذكرة صيانة", "Maintenance ticket"),
                      )
                    }}</strong>
                    <span
                      >{{ formatLabel(priorityLabels, item.priority) }} ·
                      {{
                        formatLabel(maintenanceStatusLabels, item.status)
                      }}</span
                    >
                  </button>
                  <div
                    v-if="
                      !dashboardStats.today_operations.housekeeping.length &&
                      !dashboardStats.today_operations.maintenance.length
                    "
                  >
                    <strong>لا توجد مهام بعد</strong
                    ><span>المهام المسجلة في قاعدة البيانات ستظهر هنا</span>
                  </div>
                </div>
              </article>
            </div>
          </section>

          <section v-else class="resource-page">
            <div class="resource-head">
              <div>
                <h2>{{ pageTitle }}</h2>
                <p>
                  إدارة بياناتك اليومية من مكان واحد وبحسب الصلاحيات الممنوحة
                  لحسابك.
                </p>
              </div>
              <button
                v-if="canCreateActive"
                class="btn gradient text-white"
                type="button"
                @click="handleAddNew"
              >
                <Plus :size="18" />
                إضافة جديد
              </button>
            </div>

            <section v-if="activeFilterConfig" class="filter-shell glass">
              <div class="filter-shell-head">
                <div>
                  <strong>البحث والفلترة</strong>
                  <span>{{ activeFilterSummary }}</span>
                </div>
                <button
                  v-if="activeFiltersDirty"
                  class="btn ghost filter-reset-btn"
                  type="button"
                  @click="resetActiveFilters"
                >
                  إعادة ضبط
                </button>
              </div>

              <div class="filter-grid">
                <label class="filter-field">
                  <span>{{ activeFilterConfig.filterLabel }}</span>
                  <select v-model="sectionFilters[activeTab].filter">
                    <option
                      v-for="option in activeFilterConfig.filterOptions"
                      :key="`${activeTab}-filter-${option.value}`"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                </label>

                <label class="filter-field">
                  <span>الترتيب</span>
                  <select v-model="sectionFilters[activeTab].sort">
                    <option
                      v-for="option in activeFilterConfig.sortOptions"
                      :key="`${activeTab}-sort-${option.value}`"
                      :value="option.value"
                    >
                      {{ option.label }}
                    </option>
                  </select>
                </label>
              </div>
            </section>

            <div v-if="activeTab === 'properties'" class="management-grid">
              <form
                v-if="can('canManageProperties')"
                class="next-form compact glass"
                @submit.prevent="saveProperty"
              >
                <select v-model="propertyForm.owner_id">
                  <option value="">بدون مالك محدد</option>
                  <option
                    v-for="owner in availableOwners"
                    :key="owner.id"
                    :value="owner.id"
                  >
                    {{ owner.full_name }}
                  </option>
                </select>
                <input
                  v-model="propertyForm.name"
                  placeholder="اسم العقار"
                  required
                />
                <input
                  v-model="propertyForm.name_ar"
                  placeholder="الاسم العربي"
                />
                <input
                  v-model="propertyForm.address"
                  placeholder="العنوان"
                  required
                />
                <input
                  v-model="propertyForm.city"
                  placeholder="المدينة"
                  required
                />
                <input
                  v-model="propertyForm.property_type"
                  placeholder="النوع"
                  required
                />
                <input
                  v-model.number="propertyForm.total_units"
                  type="number"
                  min="0"
                  placeholder="عدد الوحدات"
                />
                <select v-model="propertyForm.status">
                  <option value="active">نشط</option>
                  <option value="inactive">غير نشط</option>
                  <option value="maintenance">صيانة</option>
                </select>
                <div class="form-actions">
                  <button
                    class="btn gradient text-white"
                    type="submit"
                    :disabled="saving === 'العقار'"
                  >
                    {{ editingPropertyId ? "تحديث العقار" : "حفظ العقار" }}
                  </button>
                  <button
                    v-if="editingPropertyId"
                    class="btn ghost"
                    type="button"
                    @click="resetProperty"
                  >
                    إلغاء التعديل
                  </button>
                </div>
              </form>

              <article
                v-for="property in paginatedProperties"
                :key="property.id"
                class="property-card glass"
              >
                <div class="property-image">
                  <img
                    src="https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80"
                    alt=""
                  />
                  <span>{{
                    formatLabel(propertyStatusLabels, property.status)
                  }}</span>
                </div>
                <div class="property-body">
                  <h3>{{ property.name_ar || property.name }}</h3>
                  <p>{{ property.address }}, {{ property.city }}</p>
                  <small v-if="property.owner?.full_name"
                    >المالك: {{ property.owner.full_name }}</small
                  >
                  <div>
                    <strong>{{ property.total_units || 0 }}</strong
                    ><span>الوحدات</span>
                  </div>
                  <button
                    class="detail-link-button"
                    type="button"
                    @click="openDetail('properties', property)"
                  >
                    Ø¹Ø±Ø¶ Ø§Ù„ØªÙØ§ØµÙŠÙ„
                  </button>
                  <div v-if="can('canManageProperties')" class="record-actions">
                    <button
                      class="icon-text-button"
                      type="button"
                      @click="editProperty(property)"
                    >
                      <Pencil :size="16" />
                      تعديل
                    </button>
                    <button
                      class="icon-text-button danger"
                      type="button"
                      :disabled="
                        deletingResource === `/properties/${property.id}`
                      "
                      @click="
                        deleteResource(
                          'العقار',
                          `/properties/${property.id}`,
                          'canManageProperties',
                        )
                      "
                    >
                      <Trash2 :size="16" />
                      حذف
                    </button>
                  </div>
                </div>
              </article>
              <article
                v-if="!filteredProperties.length"
                class="data-card glass empty-filter-card"
              >
                <strong>{{ activeEmptyState.title }}</strong>
                <span>{{ activeEmptyState.description }}</span>
              </article>

              <nav
                v-if="activePagination && activePagination.visible"
                class="pagination-shell glass"
                aria-label="Properties pagination"
              >
                <div class="pagination-summary">
                  عرض {{ activePagination.startItem }} -
                  {{ activePagination.endItem }} من
                  {{ activePagination.totalItems }}
                </div>
                <div class="pagination-controls">
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="activePagination.currentPage === 1"
                    @click="goToPage(activePagination.currentPage - 1)"
                  >
                    السابق
                  </button>
                  <button
                    v-for="page in activePagination.pages"
                    :key="`properties-page-${page}`"
                    class="pagination-btn"
                    :class="{ active: activePagination.currentPage === page }"
                    type="button"
                    @click="goToPage(page)"
                  >
                    {{ page }}
                  </button>
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="
                      activePagination.currentPage ===
                      activePagination.totalPages
                    "
                    @click="goToPage(activePagination.currentPage + 1)"
                  >
                    التالي
                  </button>
                </div>
              </nav>
            </div>

            <section
              v-if="activeTab === 'properties' && showDetailPanel"
              class="detail-shell glass"
            >
              <div class="detail-shell-head">
                <div>
                  <strong>Ù„ÙˆØ­Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„</strong>
                  <span
                    >Ø¹Ø±Ø¶ Ù…ÙˆØ­Ø¯ Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù†ØµØ± Ø§Ù„Ù…Ø­Ø¯Ø¯
                    ÙˆØ§Ù„Ø¹Ù„Ø§Ù‚Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡.</span
                  >
                </div>
                <button
                  v-if="detailRecord || detailError"
                  class="btn ghost detail-close-btn"
                  type="button"
                  @click="closeDetail"
                >
                  Ø¥ØºÙ„Ø§Ù‚
                </button>
              </div>

              <div v-if="detailLoading" class="detail-empty-state">
                Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªÙØ§ØµÙŠÙ„...
              </div>

              <div v-else-if="detailError" class="detail-empty-state error">
                {{ detailError }}
              </div>

              <div v-else-if="detailRecord" class="detail-layout">
                <article class="detail-panel detail-summary-panel">
                  <div class="detail-summary-head">
                    <div>
                      <strong>{{ detailTitle }}</strong>
                      <span v-if="detailSubtitle">{{ detailSubtitle }}</span>
                    </div>

                    <div class="detail-badge-list">
                      <span
                        v-for="badge in detailBadges"
                        :key="badge"
                        class="detail-badge"
                        >{{ badge }}</span
                      >
                    </div>
                  </div>

                  <div class="detail-facts-grid">
                    <div
                      v-for="fact in detailFacts"
                      :key="fact.label"
                      class="detail-fact-card"
                    >
                      <span>{{ fact.label }}</span>
                      <strong>{{ fact.value }}</strong>
                    </div>
                  </div>
                </article>

                <article v-if="detailMetrics.length" class="detail-panel">
                  <div class="detail-panel-head">
                    <strong>Ù…Ø¤Ø´Ø±Ø§Øª Ø³Ø±ÙŠØ¹Ø©</strong>
                  </div>

                  <div class="detail-metrics-grid">
                    <div
                      v-for="metric in detailMetrics"
                      :key="metric.label"
                      class="detail-metric-card"
                    >
                      <span>{{ metric.label }}</span>
                      <strong>{{ metric.value }}</strong>
                    </div>
                  </div>
                </article>

                <article
                  v-for="note in detailNotes"
                  :key="note.title"
                  class="detail-panel"
                >
                  <div class="detail-panel-head">
                    <strong>{{ note.title }}</strong>
                  </div>
                  <p class="detail-note-body">{{ note.body }}</p>
                </article>

                <article
                  v-for="group in detailRelatedSections"
                  :key="group.title"
                  class="detail-panel"
                >
                  <div class="detail-panel-head">
                    <strong>{{ group.title }}</strong>
                  </div>

                  <div v-if="group.items.length" class="detail-related-list">
                    <button
                      v-for="linkedItem in group.items"
                      :key="`${group.title}-${linkedItem.id}`"
                      class="detail-related-item"
                      type="button"
                      :disabled="
                        !linkedItem.section ||
                        !hasVisibleSection(linkedItem.section)
                      "
                      @click="
                        linkedItem.section &&
                        openLinkedDetail(linkedItem.section, linkedItem.id)
                      "
                    >
                      <strong>{{ linkedItem.title }}</strong>
                      <span>{{ linkedItem.subtitle }}</span>
                    </button>
                  </div>

                  <div v-else class="detail-empty-inline">
                    {{ group.empty }}
                  </div>
                </article>
              </div>

              <div v-else class="detail-empty-state">
                {{ detailPrompt }}
              </div>
            </section>

            <div
              v-if="activeTab !== 'properties'"
              class="management-grid list-mode"
            >
              <form
                v-if="activeTab === 'units' && can('canManageUnits')"
                class="next-form compact glass"
                @submit.prevent="saveUnit"
              >
                <select v-model="unitForm.property_id" required>
                  <option disabled value="">اختر العقار</option>
                  <option
                    v-for="property in resources.properties"
                    :key="property.id"
                    :value="property.id"
                  >
                    {{ property.name_ar || property.name }}
                  </option>
                </select>
                <select v-model="unitForm.owner_id">
                  <option value="">بدون مالك محدد</option>
                  <option
                    v-for="owner in availableOwners"
                    :key="owner.id"
                    :value="owner.id"
                  >
                    {{ owner.full_name }}
                  </option>
                </select>
                <input
                  v-model="unitForm.unit_number"
                  placeholder="رقم الوحدة"
                  required
                />
                <input v-model="unitForm.unit_name" placeholder="اسم الوحدة" />
                <input
                  v-model="unitForm.unit_type"
                  placeholder="النوع"
                  required
                />
                <input
                  v-model.number="unitForm.base_price"
                  type="number"
                  placeholder="السعر"
                />
                <select v-model="unitForm.status">
                  <option value="available">متاحة</option>
                  <option value="occupied">مشغولة</option>
                  <option value="cleaning">تنظيف</option>
                  <option value="maintenance">صيانة</option>
                  <option value="blocked">محجوبة</option>
                </select>
                <div class="form-actions">
                  <button
                    class="btn gradient text-white"
                    type="submit"
                    :disabled="saving === 'الوحدة'"
                  >
                    {{ editingUnitId ? "تحديث الوحدة" : "حفظ الوحدة" }}
                  </button>
                  <button
                    v-if="editingUnitId"
                    class="btn ghost"
                    type="button"
                    @click="resetUnit"
                  >
                    إلغاء التعديل
                  </button>
                </div>
              </form>

              <form
                v-if="
                  activeTab === 'reservations' && can('canManageReservations')
                "
                class="next-form compact glass"
                @submit.prevent="
                  createResource(
                    'الحجز',
                    '/reservations',
                    reservationForm,
                    resetReservation,
                    'canManageReservations',
                  )
                "
              >
                <select v-model="reservationForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option
                    v-for="unit in resources.units"
                    :key="unit.id"
                    :value="unit.id"
                  >
                    {{ unit.unit_name || unit.unit_number }}
                  </option>
                </select>
                <input
                  v-model="reservationForm.guest_name"
                  placeholder="اسم الضيف"
                  required
                />
                <input
                  v-model="reservationForm.guest_email"
                  type="email"
                  placeholder="البريد"
                  required
                />
                <input
                  v-model="reservationForm.guest_phone"
                  placeholder="الجوال"
                  required
                />
                <input
                  v-model="reservationForm.check_in_date"
                  type="date"
                  required
                />
                <input
                  v-model="reservationForm.check_out_date"
                  type="date"
                  required
                />
                <button class="btn gradient text-white" type="submit">
                  حفظ الحجز
                </button>
              </form>

              <template v-else-if="activeTab === 'messages'">
                <div class="messages-page">
                  <aside class="messages-sidebar glass">
                    <div class="sidebar-header">
                      <h2>الرسائل</h2>

                      <div class="search-box">
                        <input
                          type="text"
                          placeholder="البحث في المحادثات..."
                        />
                      </div>
                    </div>

                    <div class="conversation-list">
                      <article
                        v-for="conversation in conversations"
                        :key="conversation.id"
                        class="conversation-card"
                        :class="{
                          active: selectedConversation?.id === conversation.id,
                        }"
                        @click="selectedConversation = conversation"
                      >
                        <div class="conversation-top">
                          <div>
                            <h4>{{ conversation.guest_name }}</h4>

                            <small>
                              {{ conversation.property }}
                            </small>
                          </div>

                          <span
                            class="channel-badge"
                            :class="conversation.channel"
                          >
                            {{ conversation.channel }}
                          </span>
                        </div>
                      </article>

                      <div
                        v-if="!conversations.length"
                        class="empty-conversations"
                      >
                        لا توجد محادثات
                      </div>
                    </div>
                  </aside>

                  <!-- ===========================
          Chat
    ============================ -->

                  <section class="chat-panel glass">
                    <template v-if="selectedConversation">
                      <!-- Header -->

                      <header class="chat-header">
                        <div>
                          <h3>{{ selectedConversation.guest_name }}</h3>

                          <small>
                            {{ selectedConversation.property }}
                          </small>
                        </div>

                        <span
                          class="channel-badge"
                          :class="selectedConversation.channel"
                        >
                          {{ selectedConversation.channel }}
                        </span>
                      </header>

                      <!-- Messages -->

                      <div class="chat-messages">
                        <article
                          v-for="message in messages"
                          :key="message.id"
                          class="message-row"
                          :class="message.sender_type"
                        >
                          <div class="message-bubble">
                            <p>{{ message.message }}</p>

                            <span class="message-time">
                              {{ message.time }}
                            </span>
                          </div>

                          <button
                            v-if="message.sender_type === 'host'"
                            class="delete-message"
                          >
                            حذف
                          </button>
                        </article>

                        <div v-if="!messages.length" class="empty-chat">
                          <p>لم يتم إرسال أي رسائل بعد</p>
                          <small>ابدأ المحادثة بإرسال رسالة.</small>
                        </div>
                      </div>

                      <!-- AI Suggestions -->

                      <div class="ai-suggestions">
                        <div class="ai-title">✨ اقتراحات ذكية</div>

                        <div class="suggestion-list">
                          <button
                            v-for="suggestion in aiSuggestions"
                            :key="suggestion"
                            class="suggestion-chip"
                          >
                            {{ suggestion }}
                          </button>
                        </div>
                      </div>

                      <!-- Input -->

                      <footer class="chat-input">
                        <textarea
                          v-model="messageForm.message_content"
                          rows="2"
                          placeholder="اكتب رسالتك هنا..."
                        ></textarea>

                        <button class="send-btn">➜</button>
                      </footer>
                    </template>

                    <!-- No Conversation -->

                    <div v-else class="no-chat">اختر محادثة لعرض الرسائل</div>
                  </section>
                </div>
              </template>

              <form
                v-if="
                  activeTab === 'housekeeping' && can('canManageHousekeeping')
                "
                class="next-form compact glass"
                @submit.prevent="
                  createResource(
                    'مهمة التنظيف',
                    '/housekeeping-tasks',
                    housekeepingForm,
                    resetHousekeeping,
                    'canManageHousekeeping',
                  )
                "
              >
                <select v-model="housekeepingForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option
                    v-for="unit in resources.units"
                    :key="unit.id"
                    :value="unit.id"
                  >
                    {{ unit.unit_name || unit.unit_number }}
                  </option>
                </select>
                <select v-model="housekeepingForm.reservation_id">
                  <option value="">بدون حجز مرتبط</option>
                  <option
                    v-for="reservation in reservationsForHousekeeping"
                    :key="reservation.id"
                    :value="reservation.id"
                  >
                    {{ reservation.guest_name }} -
                    {{ reservation.check_in_date }}
                  </option>
                </select>
                <input
                  v-model="housekeepingForm.scheduled_date"
                  type="date"
                  required
                />
                <select v-model="housekeepingForm.priority">
                  <option value="medium">متوسط</option>
                  <option value="high">مرتفع</option>
                  <option value="urgent">عاجل</option>
                </select>
                <textarea
                  v-model="housekeepingForm.notes"
                  placeholder="ملاحظات"
                ></textarea>
                <button class="btn gradient text-white" type="submit">
                  حفظ المهمة
                </button>
              </form>

              <form
                v-if="
                  activeTab === 'maintenance' && can('canManageMaintenance')
                "
                class="next-form compact glass"
                @submit.prevent="
                  createResource(
                    'تذكرة الصيانة',
                    '/maintenance-tickets',
                    maintenanceForm,
                    resetMaintenance,
                    'canManageMaintenance',
                  )
                "
              >
                <select v-model="maintenanceForm.unit_id" required>
                  <option disabled value="">اختر الوحدة</option>
                  <option
                    v-for="unit in resources.units"
                    :key="unit.id"
                    :value="unit.id"
                  >
                    {{ unit.unit_name || unit.unit_number }}
                  </option>
                </select>
                <input
                  v-model="maintenanceForm.title"
                  placeholder="عنوان المشكلة"
                  required
                />
                <select v-model="maintenanceForm.priority">
                  <option value="medium">متوسط</option>
                  <option value="high">مرتفع</option>
                  <option value="critical">حرج</option>
                </select>
                <textarea
                  v-model="maintenanceForm.description"
                  placeholder="وصف المشكلة"
                  required
                ></textarea>
                <button class="btn gradient text-white" type="submit">
                  حفظ التذكرة
                </button>
              </form>

              <template v-if="activeTab === 'units'">
                <div class="units-grid">
                  <article
                    v-for="unit in paginatedUnits"
                    :key="unit.id"
                    class="unit-card glass"
                  >
                    <!-- Image -->
                    <div class="unit-card-image">
                      <div class="unit-status" :class="'status-' + unit.status">
                        {{ formatLabel(unitStatusLabels, unit.status) }}
                      </div>

                      <Home :size="64" class="unit-placeholder" />
                    </div>

                    <!-- Content -->
                    <div class="unit-card-body">
                      <div class="unit-property">
                        {{
                          unit.property?.name_ar ||
                          unit.property?.name ||
                          "بدون عقار"
                        }}
                      </div>

                      <h3 class="unit-name">
                        {{ unit.unit_name || unit.unit_number }}
                      </h3>

                      <div class="unit-meta">
                        <div class="meta-item">
                          <DoorOpen :size="16" />
                          <span>{{ unit.unit_type }}</span>
                        </div>

                        <div class="meta-item">
                          <Users :size="16" />
                          <span>{{ unit.max_guests || 0 }} ضيوف</span>
                        </div>

                        <div class="meta-item">
                          <BedDouble :size="16" />
                          <span>{{ unit.bedrooms || 0 }} أسرة</span>
                        </div>
                      </div>

                      <div class="unit-footer">
                        <div class="unit-price">
                          <small>السعر في الليلة</small>

                          <strong>
                            {{ formatMoney(unit.base_price) }}
                          </strong>
                        </div>

                        <div class="unit-actions">
                          <button
                            class="icon-btn"
                            @click="openDetail('units', unit)"
                          >
                            <Eye :size="18" />
                          </button>

                          <button
                            v-if="can('canManageUnits')"
                            class="icon-btn"
                            @click="editUnit(unit)"
                          >
                            <Pencil :size="18" />
                          </button>

                          <button
                            v-if="can('canManageUnits')"
                            class="icon-btn danger"
                            :disabled="deletingResource === `/units/${unit.id}`"
                            @click="
                              deleteResource(
                                'الوحدة',
                                `/units/${unit.id}`,
                                'canManageUnits',
                              )
                            "
                          >
                            <Trash2 :size="18" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>

                  <article v-if="!filteredUnits.length" class="data-card glass">
                    <strong>{{ activeEmptyState.title }}</strong>
                    <span>{{ activeEmptyState.description }}</span>
                  </article>
                </div>
              </template>

              <template v-else-if="activeTab === 'calendar'">
                <section class="calendar-shell glass">
                  <div class="calendar-toolbar">
                    <div>
                      <strong class="calendar-title">{{
                        calendarTitle
                      }}</strong>
                      <span class="calendar-subtitle">
                        {{ resources.reservations.length }} حجز
                        <template v-if="resources.units.length">
                          · {{ resources.units.length }} وحدة
                        </template>
                      </span>
                    </div>

                    <div class="calendar-toolbar-actions">
                      <div class="calendar-switch">
                        <button
                          v-for="(label, key) in calendarViewLabels"
                          :key="key"
                          class="calendar-switch-btn"
                          :class="{ active: calendarView === key }"
                          type="button"
                          @click="setCalendarView(key)"
                        >
                          {{ label }}
                        </button>
                      </div>

                      <div class="calendar-nav">
                        <button
                          class="calendar-nav-btn"
                          type="button"
                          @click="moveCalendar(-1)"
                        >
                          <ChevronRight :size="18" />
                        </button>
                        <button
                          class="calendar-today-btn"
                          type="button"
                          @click="jumpToToday"
                        >
                          اليوم
                        </button>
                        <button
                          class="calendar-nav-btn"
                          type="button"
                          @click="moveCalendar(1)"
                        >
                          <ChevronLeft :size="18" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class="calendar-legend">
                    <span><i class="legend-dot is-open"></i> توفر جيد</span>
                    <span
                      ><i class="legend-dot is-medium"></i> إشغال متوسط</span
                    >
                    <span><i class="legend-dot is-busy"></i> إشغال مرتفع</span>
                  </div>

                  <div v-if="calendarView === 'month'" class="calendar-month">
                    <div class="calendar-weekdays">
                      <span v-for="label in weekdayLabels" :key="label">{{
                        label
                      }}</span>
                    </div>

                    <div class="calendar-grid">
                      <button
                        v-for="day in calendarMonthDays"
                        :key="day.key"
                        class="calendar-cell"
                        :class="[
                          day.occupancyTone,
                          { muted: !day.isCurrentMonth, today: day.isToday },
                        ]"
                        type="button"
                        @click="openCalendarDay(day.date)"
                      >
                        <div class="calendar-cell-head">
                          <strong>{{ day.dayNumber }}</strong>
                          <small>{{ day.occupancyRate }}%</small>
                        </div>

                        <div class="calendar-cell-meta">
                          <span>{{ day.occupiedUnits }} مشغول</span>
                          <span>{{ day.availableUnits }} متاح</span>
                        </div>

                        <div class="calendar-meter">
                          <span
                            :style="{ width: `${day.occupancyRate}%` }"
                          ></span>
                        </div>

                        <div class="calendar-bookings">
                          <span
                            v-for="reservation in day.reservations.slice(0, 2)"
                            :key="reservation.id"
                            class="booking-pill"
                            :class="reservation.statusClass"
                          >
                            {{ reservation.unitLabel }} ·
                            {{ reservation.guestLabel }}
                          </span>
                          <span
                            v-if="day.reservations.length > 2"
                            class="booking-more"
                          >
                            +{{ day.reservations.length - 2 }} أخرى
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div
                    v-else-if="calendarView === 'week'"
                    class="calendar-week"
                  >
                    <article
                      v-for="day in calendarWeekDays"
                      :key="day.key"
                      class="calendar-day-column"
                      :class="[day.occupancyTone, { today: day.isToday }]"
                    >
                      <header class="calendar-day-header">
                        <strong>{{ day.shortLabel }}</strong>
                        <span
                          >{{ day.occupiedUnits }} /
                          {{ day.totalUnits || day.occupiedUnits }} إشغال</span
                        >
                      </header>

                      <div class="calendar-meter">
                        <span
                          :style="{ width: `${day.occupancyRate}%` }"
                        ></span>
                      </div>

                      <div class="calendar-day-items">
                        <button
                          v-for="reservation in day.reservations"
                          :key="reservation.id"
                          class="calendar-reservation"
                          :class="reservation.statusClass"
                          type="button"
                          @click="openCalendarDay(day.date)"
                        >
                          <strong>{{ reservation.guestLabel }}</strong>
                          <span>{{ reservation.unitLabel }}</span>
                          <small>{{ reservation.statusLabel }}</small>
                        </button>

                        <div
                          v-if="!day.reservations.length"
                          class="calendar-empty-day"
                        >
                          <strong>متاح</strong>
                          <span>لا توجد حجوزات في هذا اليوم</span>
                        </div>
                      </div>
                    </article>
                  </div>

                  <div v-else class="calendar-day-view">
                    <div class="calendar-day-summary">
                      <article class="calendar-stat glass">
                        <strong>الإشغال</strong>
                        <span
                          >{{ calendarCurrentDay.occupiedUnits }} /
                          {{
                            calendarCurrentDay.totalUnits ||
                            calendarCurrentDay.occupiedUnits
                          }}</span
                        >
                      </article>
                      <article class="calendar-stat glass">
                        <strong>التوفر</strong>
                        <span
                          >{{ calendarCurrentDay.availableUnits }} وحدة</span
                        >
                      </article>
                      <article class="calendar-stat glass">
                        <strong>الحجوزات</strong>
                        <span
                          >{{
                            calendarCurrentDay.reservations.length
                          }}
                          حجز</span
                        >
                      </article>
                    </div>

                    <div class="calendar-day-layout">
                      <section class="calendar-day-panel glass">
                        <div class="calendar-panel-head">
                          <strong>{{ calendarCurrentDay.fullLabel }}</strong>
                          <span
                            >{{ calendarCurrentDay.occupancyRate }}% إشغال</span
                          >
                        </div>

                        <div class="calendar-meter large">
                          <span
                            :style="{
                              width: `${calendarCurrentDay.occupancyRate}%`,
                            }"
                          ></span>
                        </div>

                        <div class="calendar-day-items">
                          <article
                            v-for="reservation in calendarCurrentDay.reservations"
                            :key="reservation.id"
                            class="calendar-reservation expanded"
                            :class="reservation.statusClass"
                          >
                            <strong>{{ reservation.guestLabel }}</strong>
                            <span
                              >{{ reservation.unitLabel
                              }}<template v-if="reservation.propertyLabel">
                                · {{ reservation.propertyLabel }}</template
                              ></span
                            >
                            <small
                              >{{ reservation.check_in_date }} -
                              {{ reservation.check_out_date }} ·
                              {{ reservation.statusLabel }}</small
                            >
                          </article>

                          <div
                            v-if="!calendarCurrentDay.reservations.length"
                            class="calendar-empty-day"
                          >
                            <strong>اليوم متاح بالكامل</strong>
                            <span>لا توجد حجوزات نشطة على هذا التاريخ</span>
                          </div>
                        </div>
                      </section>

                      <section class="calendar-day-panel glass">
                        <div class="calendar-panel-head">
                          <strong>حالة الوحدات</strong>
                          <span>رؤية بصرية للتوفر والإشغال</span>
                        </div>

                        <div class="unit-availability-list">
                          <article
                            v-for="unit in calendarUnitsForDay"
                            :key="unit.id"
                            class="unit-availability-card"
                            :class="{ occupied: unit.occupied }"
                          >
                            <div>
                              <strong>{{ unit.name }}</strong>
                              <span>{{ unit.property || "بدون عقار" }}</span>
                            </div>
                            <b>{{ unit.occupied ? "مشغولة" : "متاحة" }}</b>
                          </article>

                          <div
                            v-if="!calendarUnitsForDay.length"
                            class="calendar-empty-day"
                          >
                            <strong>لا توجد وحدات للعرض</strong>
                            <span
                              >أضف وحدات أولًا حتى يظهر التوفر اليومي
                              بصريًا</span
                            >
                          </div>
                        </div>
                      </section>
                    </div>
                  </div>
                </section>
              </template>

              <template v-else-if="activeTab === 'channels'">
                <div class="channels-page">
                  <!-- Channels Grid -->
                  <div v-if="filteredChannels.length" class="channels-grid">
                    <article
                      v-for="item in paginatedChannels"
                      :key="item.source"
                      class="channel-card glass"
                    >
                      <!-- Header -->
                      <div class="channel-header">
                        <span class="status-badge connected"> متصل </span>

                        <div class="channel-title-section">
                          <div class="channel-details">
                            <h3>
                              {{
                                bookingSourceLabels[item.source] || item.source
                              }}
                            </h3>

                            <div class="last-sync">
                              <span class="sync-icon">✔</span>
                              <span>منذ 5 دقائق</span>
                            </div>
                          </div>

                          <div class="channel-logo">
                            <span v-if="item.source === 'airbnb'">🏠</span>
                            <span v-else-if="item.source === 'booking'"
                              >🅱️</span
                            >
                            <span v-else-if="item.source === 'direct'">🏨</span>
                            <span v-else-if="item.source === 'agoda'">🅰️</span>
                            <span v-else-if="item.source === 'vrbo'">🏡</span>
                            <span v-else-if="item.source === 'expedia'"
                              >✈️</span
                            >
                            <span v-else>🌐</span>
                          </div>
                        </div>
                      </div>

                      <!-- Divider -->
                      <div class="divider"></div>

                      <!-- Stats -->
                      <div class="channel-stats">
                        <div class="stat-box">
                          <span class="label">الحجوزات</span>
                          <strong>{{ item.total }}</strong>
                        </div>

                        <div class="stat-box">
                          <span class="label">الإيراد</span>
                          <strong>58,300 ريال</strong>
                        </div>

                        <div class="stat-box">
                          <span class="label">الإشغال</span>
                          <strong class="success">68%</strong>
                        </div>
                      </div>

                      <!-- Divider -->
                      <div class="divider"></div>

                      <!-- Actions -->
                      <div class="channel-actions">
                        <button class="outline-btn">
                          <span>الإعدادات</span>
                        </button>

                        <button class="outline-btn">
                          <span>مزامنة</span>
                          <span>↻</span>
                        </button>
                      </div>
                    </article>
                  </div>

                  <!-- Empty State -->
                  <div v-else class="empty-state glass">
                    <h3>{{ activeEmptyState.title }}</h3>
                    <p>{{ activeEmptyState.description }}</p>
                  </div>

                  <!-- Performance -->
                  <section
                    v-if="filteredChannels.length"
                    class="performance-card glass"
                  >
                    <h2>أداء القنوات - آخر 30 يوماً</h2>

                    <div class="performance-grid">
                      <article
                        v-for="item in paginatedChannels"
                        :key="item.source + '-performance'"
                        class="performance-item"
                      >
                        <div class="performance-header">
                          <div class="performance-name">
                            {{
                              bookingSourceLabels[item.source] || item.source
                            }}
                          </div>

                          <div class="performance-logo">
                            <span v-if="item.source === 'airbnb'">🏠</span>
                            <span v-else-if="item.source === 'booking'"
                              >🅱️</span
                            >
                            <span v-else-if="item.source === 'direct'">🏨</span>
                            <span v-else-if="item.source === 'agoda'">🅰️</span>
                            <span v-else-if="item.source === 'vrbo'">🏡</span>
                            <span v-else-if="item.source === 'expedia'"
                              >✈️</span
                            >
                            <span v-else>🌐</span>
                          </div>
                        </div>

                        <div class="performance-row">
                          <span>الحجوزات:</span>
                          <strong>{{ item.total }}</strong>
                        </div>

                        <div class="performance-row">
                          <span>الإيراد:</span>
                          <strong>58,300 ريال</strong>
                        </div>

                        <div class="performance-row">
                          <span>الإشغال:</span>
                          <strong class="success">68%</strong>
                        </div>
                      </article>
                    </div>
                  </section>
                </div>
              </template>

              <template v-else-if="activeTab === 'owners'">
                <article
                  v-for="owner in paginatedOwners"
                  :key="owner.id"
                  class="data-card glass"
                >
                  <strong>{{ owner.full_name }}</strong>
                  <button
                    class="detail-link-button"
                    type="button"
                    @click="openDetail('owners', owner)"
                  >
                    Ø¹Ø±Ø¶ Ø§Ù„ØªÙØ§ØµÙŠÙ„
                  </button>
                  <span
                    >{{ owner.email }} ·
                    {{ owner.owned_units_count || 0 }} وحدة</span
                  >
                </article>
                <article v-if="!filteredOwners.length" class="data-card glass">
                  <strong>{{ activeEmptyState.title }}</strong>
                  <span>{{ activeEmptyState.description }}</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'finance'">
                <article class="data-card glass">
                  <strong>الإيرادات المدفوعة</strong>
                  <span>{{
                    formatMoney(dashboardStats.finance.paid_revenue)
                  }}</span>
                </article>
                <article class="data-card glass">
                  <strong>الإيرادات غير المحصلة</strong>
                  <span>{{
                    formatMoney(dashboardStats.finance.unpaid_revenue)
                  }}</span>
                </article>
                <article class="data-card glass">
                  <strong>رسوم الخدمة</strong>
                  <span>{{
                    formatMoney(dashboardStats.finance.service_fees)
                  }}</span>
                </article>
                <article class="data-card glass">
                  <strong>ضريبة القيمة المضافة</strong>
                  <span>{{
                    formatMoney(dashboardStats.finance.vat_amount)
                  }}</span>
                </article>
              </template>

              <template v-else-if="activeTab === 'reports'">
                <section class="reports-shell">
                  <article class="reports-toolbar glass">
                    <div>
                      <strong>التقارير التشغيلية</strong>
                      <span
                        >لوحة تشغيلية فعلية مع رسوم بيانية وجداول متابعة وتصدير
                        حتى {{ reportStamp }}</span
                      >
                    </div>
                    <div class="reports-toolbar-actions">
                      <button
                        class="btn ghost"
                        type="button"
                        @click="exportReportsPdf"
                      >
                        تصدير PDF
                      </button>
                      <button
                        class="btn gradient text-white"
                        type="button"
                        @click="exportReportsExcel"
                      >
                        تصدير Excel
                      </button>
                    </div>
                  </article>

                  <div class="reports-summary-grid">
                    <article
                      v-for="card in reportSummaryCards"
                      :key="card.title"
                      class="report-card glass"
                    >
                      <span>{{ card.title }}</span>
                      <strong>{{ card.value }}</strong>
                      <small>{{ card.note }}</small>
                    </article>
                  </div>

                  <div class="reports-chart-grid">
                    <article class="report-panel glass report-panel-wide">
                      <div class="report-panel-head">
                        <div>
                          <strong>اتجاه الإيرادات الشهرية</strong>
                          <span>مقارنة الأداء المالي عبر الأشهر الأخيرة</span>
                        </div>
                      </div>
                      <div class="report-chart-box">
                        <Line
                          :data="reportRevenueChartData"
                          :options="reportLineChartOptions"
                        />
                      </div>
                    </article>

                    <article class="report-panel glass">
                      <div class="report-panel-head">
                        <div>
                          <strong>قنوات الحجز</strong>
                          <span>توزيع الحجوزات حسب مصدر الحجز</span>
                        </div>
                      </div>
                      <div class="report-chart-box compact">
                        <Bar
                          :data="reportBookingSourcesData"
                          :options="reportBarChartOptions"
                        />
                      </div>
                    </article>

                    <article class="report-panel glass">
                      <div class="report-panel-head">
                        <div>
                          <strong>حالة الوحدات</strong>
                          <span
                            >رؤية بصرية للتوفر والإشغال والتنظيف والصيانة</span
                          >
                        </div>
                      </div>
                      <div class="report-chart-box compact">
                        <Doughnut
                          :data="reportUnitStatusData"
                          :options="reportDoughnutOptions"
                        />
                      </div>
                    </article>
                  </div>

                  <div class="reports-table-grid">
                    <article class="report-panel glass">
                      <div class="report-panel-head">
                        <div>
                          <strong>الحجوزات القادمة</strong>
                          <span>أقرب الحجوزات التي تحتاج متابعة تشغيلية</span>
                        </div>
                      </div>
                      <div class="report-table-shell">
                        <table class="report-table">
                          <thead>
                            <tr>
                              <th>الضيف</th>
                              <th>الوحدة</th>
                              <th>الوصول</th>
                              <th>المغادرة</th>
                              <th>الحالة</th>
                              <th>تفاصيل</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr
                              v-for="item in reportUpcomingReservations"
                              :key="`report-reservation-${item.id}`"
                            >
                              <td>{{ item.guest_name || "ضيف" }}</td>
                              <td>
                                {{
                                  item.unit?.unit_name ||
                                  item.unit?.unit_number ||
                                  "بدون وحدة"
                                }}
                              </td>
                              <td>{{ formatDateOnly(item.check_in_date) }}</td>
                              <td>{{ formatDateOnly(item.check_out_date) }}</td>
                              <td>
                                {{
                                  formatLabel(
                                    reservationStatusLabels,
                                    item.status,
                                  )
                                }}
                              </td>
                              <td>
                                <button
                                  class="report-action-btn"
                                  type="button"
                                  @click="
                                    openLinkedDetail('reservations', item.id)
                                  "
                                >
                                  عرض
                                </button>
                              </td>
                            </tr>
                            <tr v-if="!reportUpcomingReservations.length">
                              <td colspan="6">
                                لا توجد حجوزات قادمة ضمن الحالات النشطة حاليًا.
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </article>

                    <article class="report-panel glass">
                      <div class="report-panel-head">
                        <div>
                          <strong>تنبيهات التشغيل</strong>
                          <span>أعلى المهام أولوية بين التنظيف والصيانة</span>
                        </div>
                      </div>
                      <div class="report-table-shell">
                        <table class="report-table">
                          <thead>
                            <tr>
                              <th>النوع</th>
                              <th>العنوان</th>
                              <th>الوحدة</th>
                              <th>التاريخ</th>
                              <th>الأولوية</th>
                              <th>الحالة</th>
                              <th>تفاصيل</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr v-for="item in reportTaskAlerts" :key="item.id">
                              <td>
                                {{
                                  item.section === "housekeeping"
                                    ? "تنظيف"
                                    : "صيانة"
                                }}
                              </td>
                              <td>{{ item.title }}</td>
                              <td>{{ item.subtitle }}</td>
                              <td>{{ item.meta }}</td>
                              <td>
                                {{ formatLabel(priorityLabels, item.priority) }}
                              </td>
                              <td>
                                {{
                                  item.section === "housekeeping"
                                    ? formatLabel(
                                        housekeepingStatusLabels,
                                        item.status,
                                      )
                                    : formatLabel(
                                        maintenanceStatusLabels,
                                        item.status,
                                      )
                                }}
                              </td>
                              <td>
                                <button
                                  class="report-action-btn"
                                  type="button"
                                  @click="
                                    openLinkedDetail(
                                      item.section,
                                      Number(String(item.id).split('-').pop()),
                                    )
                                  "
                                >
                                  عرض
                                </button>
                              </td>
                            </tr>
                            <tr v-if="!reportTaskAlerts.length">
                              <td colspan="7">
                                لا توجد مهام مفتوحة أو حرجة حاليًا.
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </article>
                  </div>

                  <article class="report-panel glass">
                    <div class="report-panel-head">
                      <div>
                        <strong>أداء العقارات</strong>
                        <span>مقارنة الإشغال والحجوزات النشطة لكل عقار</span>
                      </div>
                    </div>
                    <div class="report-table-shell">
                      <table class="report-table">
                        <thead>
                          <tr>
                            <th>العقار</th>
                            <th>المالك</th>
                            <th>عدد الوحدات</th>
                            <th>الحجوزات النشطة</th>
                            <th>الإشغال</th>
                            <th>تفاصيل</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr
                            v-for="item in reportPropertyPerformance"
                            :key="`report-property-${item.id}`"
                          >
                            <td>{{ item.name }}</td>
                            <td>{{ item.owner }}</td>
                            <td>{{ item.unitsCount }}</td>
                            <td>{{ item.activeReservationsCount }}</td>
                            <td>{{ item.occupancy }}%</td>
                            <td>
                              <button
                                class="report-action-btn"
                                type="button"
                                @click="openLinkedDetail('properties', item.id)"
                              >
                                عرض
                              </button>
                            </td>
                          </tr>
                          <tr v-if="!reportPropertyPerformance.length">
                            <td colspan="6">
                              لا توجد بيانات أداء كافية للعقارات بعد.
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </article>
                </section>
                <div v-if="false">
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
                </div>
              </template>

              <article
                v-for="item in paginatedActiveItems"
                v-else
                :key="item.id"
                class="data-card glass"
              >
                <strong>{{ cardTitle(activeTab, item) }}</strong>
                <small v-if="cardSubtitle(activeTab, item)">{{
                  cardSubtitle(activeTab, item)
                }}</small>
                <button
                  v-if="showDetailPanel"
                  class="detail-link-button"
                  type="button"
                  @click="openDetail(activeTab, item)"
                >
                  Ø¹Ø±Ø¶ Ø§Ù„ØªÙØ§ØµÙŠÙ„
                </button>
                <span>{{ cardStatusLabel(activeTab, item) }}</span>
              </article>

              <article
                v-if="
                  ![
                    'finance',
                    'reports',
                    'calendar',
                    'profile',
                    'settings',
                    'support',
                    'properties',
                    'units',
                    'channels',
                    'owners',
                  ].includes(activeTab) && !activeFilteredItems.length
                "
                class="data-card glass"
              >
                <strong>{{ activeEmptyState.title }}</strong>
                <span>{{ activeEmptyState.description }}</span>
              </article>

              <nav
                v-if="
                  activePagination &&
                  activePagination.visible &&
                  ![
                    'properties',
                    'calendar',
                    'finance',
                    'reports',
                    'profile',
                    'settings',
                    'support',
                  ].includes(activeTab)
                "
                class="pagination-shell glass"
                aria-label="Resource pagination"
              >
                <div class="pagination-summary">
                  عرض {{ activePagination.startItem }} -
                  {{ activePagination.endItem }} من
                  {{ activePagination.totalItems }}
                </div>
                <div class="pagination-controls">
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="activePagination.currentPage === 1"
                    @click="goToPage(activePagination.currentPage - 1)"
                  >
                    السابق
                  </button>
                  <button
                    v-for="page in activePagination.pages"
                    :key="`${activeTab}-page-${page}`"
                    class="pagination-btn"
                    :class="{ active: activePagination.currentPage === page }"
                    type="button"
                    @click="goToPage(page)"
                  >
                    {{ page }}
                  </button>
                  <button
                    class="pagination-btn"
                    type="button"
                    :disabled="
                      activePagination.currentPage ===
                      activePagination.totalPages
                    "
                    @click="goToPage(activePagination.currentPage + 1)"
                  >
                    التالي
                  </button>
                </div>
              </nav>

              <section v-if="showDetailPanel" class="detail-shell glass">
                <div class="detail-shell-head">
                  <div>
                    <strong>Ù„ÙˆØ­Ø© Ø§Ù„ØªÙØ§ØµÙŠÙ„</strong>
                    <span
                      >Ø¹Ø±Ø¶ Ù…ÙˆØ­Ø¯ Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¹Ù†ØµØ± Ø§Ù„Ù…Ø­Ø¯Ø¯
                      ÙˆØ§Ù„Ø¹Ù„Ø§Ù‚Ø§Øª Ø§Ù„Ù…Ø±ØªØ¨Ø·Ø© Ø¨Ù‡.</span
                    >
                  </div>
                  <button
                    v-if="detailRecord || detailError"
                    class="btn ghost detail-close-btn"
                    type="button"
                    @click="closeDetail"
                  >
                    Ø¥ØºÙ„Ø§Ù‚
                  </button>
                </div>

                <div v-if="detailLoading" class="detail-empty-state">
                  Ø¬Ø§Ø±ÙŠ ØªØ­Ù…ÙŠÙ„ Ø§Ù„ØªÙØ§ØµÙŠÙ„...
                </div>

                <div v-else-if="detailError" class="detail-empty-state error">
                  {{ detailError }}
                </div>

                <div v-else-if="detailRecord" class="detail-layout">
                  <article class="detail-panel detail-summary-panel">
                    <div class="detail-summary-head">
                      <div>
                        <strong>{{ detailTitle }}</strong>
                        <span v-if="detailSubtitle">{{ detailSubtitle }}</span>
                      </div>

                      <div class="detail-badge-list">
                        <span
                          v-for="badge in detailBadges"
                          :key="badge"
                          class="detail-badge"
                          >{{ badge }}</span
                        >
                      </div>
                    </div>

                    <div class="detail-facts-grid">
                      <div
                        v-for="fact in detailFacts"
                        :key="fact.label"
                        class="detail-fact-card"
                      >
                        <span>{{ fact.label }}</span>
                        <strong>{{ fact.value }}</strong>
                      </div>
                    </div>
                  </article>

                  <article v-if="detailMetrics.length" class="detail-panel">
                    <div class="detail-panel-head">
                      <strong>Ù…Ø¤Ø´Ø±Ø§Øª Ø³Ø±ÙŠØ¹Ø©</strong>
                    </div>

                    <div class="detail-metrics-grid">
                      <div
                        v-for="metric in detailMetrics"
                        :key="metric.label"
                        class="detail-metric-card"
                      >
                        <span>{{ metric.label }}</span>
                        <strong>{{ metric.value }}</strong>
                      </div>
                    </div>
                  </article>

                  <article
                    v-for="note in detailNotes"
                    :key="note.title"
                    class="detail-panel"
                  >
                    <div class="detail-panel-head">
                      <strong>{{ note.title }}</strong>
                    </div>
                    <p class="detail-note-body">{{ note.body }}</p>
                  </article>

                  <article
                    v-for="group in detailRelatedSections"
                    :key="group.title"
                    class="detail-panel"
                  >
                    <div class="detail-panel-head">
                      <strong>{{ group.title }}</strong>
                    </div>

                    <div v-if="group.items.length" class="detail-related-list">
                      <button
                        v-for="linkedItem in group.items"
                        :key="`${group.title}-${linkedItem.id}`"
                        class="detail-related-item"
                        type="button"
                        :disabled="
                          !linkedItem.section ||
                          !hasVisibleSection(linkedItem.section)
                        "
                        @click="
                          linkedItem.section &&
                          openLinkedDetail(linkedItem.section, linkedItem.id)
                        "
                      >
                        <strong>{{ linkedItem.title }}</strong>
                        <span>{{ linkedItem.subtitle }}</span>
                      </button>
                    </div>

                    <div v-else class="detail-empty-inline">
                      {{ group.empty }}
                    </div>
                  </article>
                </div>

                <div v-else class="detail-empty-state">
                  {{ detailPrompt }}
                </div>
              </section>

              <section v-if="activeTab === 'profile'" class="profile-shell">
                <article class="profile-hero glass">
                  <div class="profile-hero-main">
                    <div class="profile-avatar xl gradient">
                      {{ (auth.user?.full_name || "أ").charAt(0) }}
                    </div>
                    <div class="profile-hero-copy">
                      <strong>{{
                        auth.user?.full_name || "مستخدم المنصة"
                      }}</strong>
                      <span>{{
                        auth.user?.email || "لا يوجد بريد إلكتروني"
                      }}</span>
                      <b>{{ roleLabel }}</b>
                    </div>
                  </div>

                  <div class="profile-badges">
                    <span class="profile-badge">{{ accountStatusLabel }}</span>
                    <span class="profile-badge">{{ languageLabel }}</span>
                    <span class="profile-badge"
                      >{{ allowedPermissions.length }} صلاحية</span
                    >
                  </div>
                </article>

                <div class="profile-grid">
                  <article class="profile-card-panel glass">
                    <div class="profile-panel-head">
                      <div>
                        <strong>معلومات الحساب</strong>
                        <span>بيانات المستخدم الأساسية والدور الحالي</span>
                      </div>
                    </div>

                    <div class="profile-facts">
                      <div>
                        <span>الاسم الكامل</span
                        ><strong>{{
                          auth.user?.full_name || "غير متوفر"
                        }}</strong>
                      </div>
                      <div>
                        <span>البريد الإلكتروني</span
                        ><strong>{{ auth.user?.email || "غير متوفر" }}</strong>
                      </div>
                      <div>
                        <span>رقم الجوال</span
                        ><strong>{{ auth.user?.phone || "غير متوفر" }}</strong>
                      </div>
                      <div>
                        <span>الشركة</span
                        ><strong>{{
                          auth.user?.company_name || "غير متوفر"
                        }}</strong>
                      </div>
                      <div>
                        <span>الدور</span><strong>{{ roleLabel }}</strong>
                      </div>
                      <div>
                        <span>آخر دخول</span
                        ><strong>{{
                          formatDateTime(auth.user?.last_login_at)
                        }}</strong>
                      </div>
                    </div>
                  </article>

                  <form
                    class="profile-card-panel glass profile-form"
                    @submit.prevent="saveProfileSettings"
                  >
                    <div class="profile-panel-head">
                      <div>
                        <strong>تعديل البيانات</strong>
                        <span>حدّث معلومات الحساب الشخصية</span>
                      </div>
                    </div>

                    <div v-if="profileSuccess" class="profile-alert success">
                      {{ profileSuccess }}
                    </div>
                    <div v-if="profileError" class="profile-alert error">
                      {{ profileError }}
                    </div>

                    <div class="profile-form-grid">
                      <label>
                        <span>الاسم الكامل</span>
                        <input
                          v-model="profileForm.full_name"
                          type="text"
                          required
                        />
                      </label>
                      <label>
                        <span>البريد الإلكتروني</span>
                        <input
                          v-model="profileForm.email"
                          type="email"
                          dir="ltr"
                          required
                        />
                      </label>
                      <label>
                        <span>رقم الجوال</span>
                        <input
                          v-model="profileForm.phone"
                          type="text"
                          dir="ltr"
                        />
                      </label>
                      <label>
                        <span>اسم الشركة</span>
                        <input v-model="profileForm.company_name" type="text" />
                      </label>
                      <label>
                        <span>اللغة</span>
                        <select v-model="profileForm.language_preference">
                          <option value="ar">العربية</option>
                          <option value="en">English</option>
                        </select>
                      </label>
                    </div>

                    <div class="form-actions">
                      <button
                        class="btn gradient text-white"
                        type="submit"
                        :disabled="auth.loading"
                      >
                        حفظ التعديلات
                      </button>
                    </div>
                  </form>

                  <form
                    class="profile-card-panel glass profile-form"
                    @submit.prevent="savePasswordSettings"
                  >
                    <div class="profile-panel-head">
                      <div>
                        <strong>تغيير كلمة المرور</strong>
                        <span>تأكد من استخدام كلمة مرور قوية</span>
                      </div>
                    </div>

                    <div v-if="passwordSuccess" class="profile-alert success">
                      {{ passwordSuccess }}
                    </div>
                    <div v-if="passwordError" class="profile-alert error">
                      {{ passwordError }}
                    </div>

                    <div class="profile-form-grid single">
                      <label>
                        <span>كلمة المرور الحالية</span>
                        <input
                          v-model="passwordForm.current_password"
                          type="password"
                          required
                        />
                      </label>
                      <label>
                        <span>كلمة المرور الجديدة</span>
                        <input
                          v-model="passwordForm.password"
                          type="password"
                          minlength="8"
                          required
                        />
                      </label>
                      <label>
                        <span>تأكيد كلمة المرور الجديدة</span>
                        <input
                          v-model="passwordForm.password_confirmation"
                          type="password"
                          minlength="8"
                          required
                        />
                      </label>
                    </div>

                    <div class="form-actions">
                      <button
                        class="btn gradient text-white"
                        type="submit"
                        :disabled="auth.loading"
                      >
                        تحديث كلمة المرور
                      </button>
                    </div>
                  </form>

                  <article class="profile-card-panel glass">
                    <div class="profile-panel-head">
                      <div>
                        <strong>الدور والصلاحيات</strong>
                        <span>هذه الصلاحيات فعالة على حسابك حاليًا</span>
                      </div>
                    </div>

                    <div class="profile-role-box">
                      <strong>{{ roleLabel }}</strong>
                      <span>{{ auth.user?.role || "user" }}</span>
                    </div>

                    <div class="permission-list">
                      <span
                        v-for="item in allowedPermissions"
                        :key="item.permission"
                        class="permission-pill"
                      >
                        {{ item.label }}
                      </span>
                      <span
                        v-if="!allowedPermissions.length"
                        class="permission-pill muted"
                        >لا توجد صلاحيات ظاهرة</span
                      >
                    </div>
                  </article>
                </div>
              </section>

              <article
                v-if="['settings', 'support'].includes(activeTab)"
                class="placeholder glass"
              >
                <h3>{{ pageTitle }}</h3>
                <p>
                  هذا القسم يعتمد على بيانات الحساب الحالي وإعداداته، وسيتم ربط
                  إجراءاته التفصيلية عند إضافة واجهات الإدارة الخاصة به في الباك
                  اند.
                </p>
              </article>
            </div>
          </section>
        </template>
      </section>
    </section>
  </main>
</template>

<style scoped>
.calendar-shell {
  grid-column: 1 / -1;
  display: grid;
  gap: 1.25rem;
  padding: 1.4rem;
}

.calendar-toolbar,
.calendar-toolbar-actions,
.calendar-nav,
.calendar-switch,
.calendar-day-summary,
.calendar-day-layout,
.calendar-cell-head,
.calendar-cell-meta,
.calendar-panel-head,
.calendar-day-header,
.unit-availability-card {
  display: flex;
  align-items: center;
}

.calendar-toolbar,
.calendar-panel-head,
.unit-availability-card {
  justify-content: space-between;
}

.calendar-toolbar {
  gap: 1rem;
  flex-wrap: wrap;
}

.calendar-title {
  display: block;
  color: #143642;
  font-size: 1.15rem;
}

.calendar-subtitle {
  color: #5f6f76;
  font-size: 0.9rem;
}

.calendar-toolbar-actions,
.calendar-switch,
.calendar-nav,
.calendar-legend,
.calendar-day-summary,
.calendar-day-layout,
.calendar-day-items,
.unit-availability-list {
  gap: 0.75rem;
}

.calendar-toolbar-actions {
  margin-inline-start: auto;
  flex-wrap: wrap;
}

.calendar-switch-btn,
.calendar-nav-btn,
.calendar-today-btn,
.calendar-cell,
.calendar-reservation {
  border: 0;
  cursor: pointer;
}

.calendar-switch-btn,
.calendar-nav-btn,
.calendar-today-btn {
  border-radius: 999px;
  background: rgba(20, 54, 66, 0.08);
  color: #143642;
  padding: 0.65rem 0.95rem;
  transition: 0.2s ease;
}

.calendar-switch-btn.active,
.calendar-switch-btn:hover,
.calendar-nav-btn:hover,
.calendar-today-btn:hover,
.calendar-cell:hover {
  background: #143642;
  color: #fff;
}

.calendar-legend {
  display: flex;
  flex-wrap: wrap;
  color: #5f6f76;
  font-size: 0.88rem;
}

.legend-dot {
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 999px;
  display: inline-block;
  margin-inline-end: 0.45rem;
}

.legend-dot.is-open,
.calendar-cell.is-open .calendar-meter span,
.calendar-day-column.is-open .calendar-meter span {
  background: #2cb67d;
}

.legend-dot.is-medium,
.calendar-cell.is-medium .calendar-meter span,
.calendar-day-column.is-medium .calendar-meter span {
  background: #f4a261;
}

.legend-dot.is-busy,
.calendar-cell.is-busy .calendar-meter span,
.calendar-day-column.is-busy .calendar-meter span,
.calendar-meter.large span {
  background: #e76f51;
}

.calendar-month {
  display: grid;
  gap: 0.85rem;
}

.calendar-weekdays,
.calendar-grid,
.calendar-week {
  display: grid;
  gap: 0.75rem;
}

.calendar-weekdays,
.calendar-grid,
.calendar-week {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.calendar-weekdays span {
  text-align: center;
  color: #5f6f76;
  font-size: 0.85rem;
  font-weight: 700;
}

.calendar-cell,
.calendar-day-column,
.calendar-day-panel,
.calendar-stat,
.unit-availability-card {
  border-radius: 1.1rem;
}

.calendar-cell {
  min-height: 10rem;
  background: rgba(255, 255, 255, 0.72);
  padding: 0.9rem;
  text-align: right;
  display: grid;
  align-content: start;
  gap: 0.6rem;
  box-shadow: inset 0 0 0 1px rgba(20, 54, 66, 0.08);
}

.calendar-cell.muted {
  opacity: 0.58;
}

.calendar-cell.today,
.calendar-day-column.today {
  box-shadow: inset 0 0 0 2px rgba(20, 54, 66, 0.28);
}

.calendar-cell-head strong,
.calendar-day-header strong,
.calendar-panel-head strong,
.calendar-stat strong,
.unit-availability-card strong {
  color: #143642;
}

.calendar-cell-head small,
.calendar-cell-meta,
.calendar-day-header span,
.calendar-panel-head span,
.calendar-empty-day span,
.unit-availability-card span {
  color: #5f6f76;
}

.calendar-cell-meta {
  justify-content: space-between;
  font-size: 0.78rem;
}

.calendar-meter {
  width: 100%;
  height: 0.38rem;
  border-radius: 999px;
  overflow: hidden;
  background: rgba(20, 54, 66, 0.08);
}

.calendar-meter span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #7cc6d9;
}

.calendar-meter.large {
  height: 0.52rem;
}

.calendar-bookings,
.calendar-day-items,
.unit-availability-list {
  display: grid;
}

.booking-pill,
.booking-more,
.calendar-reservation,
.calendar-empty-day,
.unit-availability-card {
  background: rgba(20, 54, 66, 0.06);
  padding: 0.6rem 0.75rem;
}

.booking-pill,
.booking-more {
  border-radius: 0.8rem;
  font-size: 0.76rem;
  color: #143642;
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.calendar-day-column {
  background: rgba(255, 255, 255, 0.65);
  padding: 1rem;
  display: grid;
  align-content: start;
  gap: 0.8rem;
  box-shadow: inset 0 0 0 1px rgba(20, 54, 66, 0.08);
}

.calendar-day-items {
  gap: 0.6rem;
}

.calendar-reservation {
  border-radius: 0.95rem;
  text-align: right;
  display: grid;
  gap: 0.2rem;
  color: #143642;
}

.calendar-reservation small {
  color: #5f6f76;
}

.calendar-reservation.is-confirmed,
.booking-pill.is-confirmed {
  background: rgba(44, 182, 125, 0.16);
}

.calendar-reservation.is-pending,
.booking-pill.is-pending {
  background: rgba(244, 162, 97, 0.18);
}

.calendar-reservation.is-cancelled,
.booking-pill.is-cancelled {
  background: rgba(231, 111, 81, 0.18);
}

.calendar-reservation.is-neutral,
.booking-pill.is-neutral,
.booking-more,
.calendar-empty-day {
  background: rgba(20, 54, 66, 0.07);
}

.calendar-empty-day {
  border-radius: 1rem;
  display: grid;
  gap: 0.25rem;
  text-align: right;
}

.calendar-day-view,
.calendar-day-panel {
  display: grid;
  gap: 1rem;
}

.calendar-day-summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.calendar-stat,
.calendar-day-panel {
  padding: 1rem;
  background: rgba(255, 255, 255, 0.68);
}

.calendar-day-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
}

.unit-availability-card {
  justify-content: space-between;
  gap: 0.8rem;
}

.unit-availability-card b {
  color: #2cb67d;
}

.unit-availability-card.occupied b {
  color: #e76f51;
}

.unit-availability-card.occupied {
  background: rgba(231, 111, 81, 0.12);
}

.detail-shell,
.detail-layout,
.detail-summary-head,
.detail-badge-list,
.detail-facts-grid,
.detail-metrics-grid,
.detail-related-list {
  display: grid;
}

.detail-shell {
  grid-column: 1 / -1;
  gap: 1rem;
  padding: 1.25rem;
}

.detail-shell-head,
.detail-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.detail-shell-head strong,
.detail-panel strong,
.detail-fact-card strong,
.detail-metric-card strong,
.detail-related-item strong {
  color: #143642;
}

.detail-shell-head span,
.detail-panel-head span,
.detail-fact-card span,
.detail-metric-card span,
.detail-empty-state,
.detail-empty-inline,
.detail-related-item span,
.detail-note-body {
  color: #5f6f76;
}

.detail-layout {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.detail-panel,
.detail-link-button,
.detail-empty-state,
.detail-related-item {
  border-radius: 1rem;
}

.detail-panel {
  background: rgba(255, 255, 255, 0.72);
  padding: 1rem;
  display: grid;
  gap: 1rem;
}

.detail-summary-panel {
  grid-column: 1 / -1;
}

.detail-summary-head {
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: start;
}

.detail-badge-list {
  grid-auto-flow: column;
  gap: 0.6rem;
  align-content: start;
}

.detail-badge,
.detail-link-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: fit-content;
  padding: 0.55rem 0.85rem;
  border-radius: 999px;
  background: rgba(20, 54, 66, 0.08);
  color: #143642;
  font-weight: 600;
}

.detail-link-button {
  border: 0;
  cursor: pointer;
  margin-top: 0.6rem;
}

.detail-facts-grid,
.detail-metrics-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
}

.detail-fact-card,
.detail-metric-card,
.detail-empty-inline {
  background: rgba(20, 54, 66, 0.05);
  border-radius: 0.95rem;
  padding: 0.85rem 1rem;
  display: grid;
  gap: 0.25rem;
}

.detail-note-body {
  margin: 0;
  line-height: 1.8;
}

.detail-related-list {
  gap: 0.75rem;
}

.detail-related-item {
  border: 0;
  text-align: right;
  padding: 0.9rem 1rem;
  background: rgba(20, 54, 66, 0.06);
  display: grid;
  gap: 0.25rem;
  cursor: pointer;
}

.detail-related-item:disabled {
  cursor: default;
  opacity: 0.82;
}

.detail-empty-state {
  background: rgba(20, 54, 66, 0.05);
  padding: 1rem;
  text-align: right;
}

.detail-empty-state.error {
  background: rgba(231, 111, 81, 0.14);
  color: #b34124;
}

.detail-close-btn {
  white-space: nowrap;
}

.filter-shell,
.filter-grid,
.filter-field {
  display: grid;
}

.filter-shell {
  gap: 1rem;
  margin-bottom: 1rem;
  padding: 1.1rem 1.2rem;
}

.filter-shell-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.filter-shell-head strong,
.filter-field {
  color: #143642;
}

.filter-shell-head span,
.filter-field span {
  color: #5f6f76;
}

.filter-grid {
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.9rem;
}

.filter-field {
  gap: 0.45rem;
  font-weight: 600;
}

.filter-field select {
  width: 100%;
  border: 1px solid rgba(20, 54, 66, 0.14);
  border-radius: 0.95rem;
  padding: 0.85rem 0.95rem;
  background: rgba(255, 255, 255, 0.92);
}

.filter-field select:focus {
  outline: none;
  border-color: #143642;
  box-shadow: 0 0 0 3px rgba(20, 54, 66, 0.1);
}

.filter-reset-btn {
  white-space: nowrap;
}

.search-box input:disabled {
  opacity: 0.72;
  cursor: not-allowed;
}

.empty-filter-card {
  align-self: start;
}

.pagination-shell,
.pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.pagination-shell {
  justify-content: space-between;
  margin-top: 1rem;
  padding: 0.9rem 1rem;
}

.pagination-summary {
  color: #5f6f76;
  font-size: 0.92rem;
}

.pagination-btn {
  border: 1px solid rgba(20, 54, 66, 0.12);
  background: rgba(255, 255, 255, 0.88);
  color: #143642;
  border-radius: 0.85rem;
  padding: 0.6rem 0.85rem;
  min-width: 2.75rem;
  cursor: pointer;
  transition:
    background 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.pagination-btn:hover:not(:disabled),
.pagination-btn.active {
  background: #143642;
  color: #fff;
  transform: translateY(-1px);
}

.pagination-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.data-card small {
  color: #5f6f76;
}

.quick-actions-shell,
.quick-actions-grid {
  display: grid;
}

.quick-actions-shell {
  gap: 1rem;
  padding: 1.15rem 1.2rem;
}

.quick-actions-head strong,
.quick-action-card strong {
  color: #143642;
}

.quick-actions-head span,
.quick-action-card span {
  color: #5f6f76;
}

.quick-actions-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.9rem;
}

.quick-action-card {
  border: 1px solid rgba(20, 54, 66, 0.08);
  border-radius: 1.1rem;
  background: rgba(255, 255, 255, 0.84);
  padding: 1rem;
  display: grid;
  gap: 0.4rem;
  text-align: right;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    background 0.2s ease;
}

.quick-action-card:hover,
.quick-action-card:focus-visible {
  border-color: rgba(20, 54, 66, 0.24);
  background: rgba(255, 255, 255, 0.96);
}

.quick-action-icon {
  width: 2.4rem;
  height: 2.4rem;
  border-radius: 0.9rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 54, 66, 0.08);
  color: #143642;
}

.btn,
.sidebar-link,
.icon-button,
.user-menu,
.profile-card,
.icon-text-button,
.detail-link-button,
.detail-related-item,
.report-action-btn,
.quick-action-card,
.pagination-btn {
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease;
}

.btn,
.sidebar-link,
.icon-button,
.user-menu,
.profile-card,
.icon-text-button,
.detail-link-button,
.report-action-btn {
  cursor: pointer;
}

.btn:hover:not(:disabled),
.btn:focus-visible,
.sidebar-link:hover,
.sidebar-link:focus-visible,
.icon-button:hover,
.icon-button:focus-visible,
.user-menu:hover,
.user-menu:focus-visible,
.profile-card:hover,
.profile-card:focus-visible,
.icon-text-button:hover,
.icon-text-button:focus-visible,
.detail-link-button:hover,
.detail-link-button:focus-visible,
.detail-related-item:hover:not(:disabled),
.detail-related-item:focus-visible,
.report-action-btn:hover,
.report-action-btn:focus-visible,
.quick-action-card:hover,
.quick-action-card:focus-visible {
  transform: translateY(-2px);
  box-shadow: 0 16px 34px rgba(20, 54, 66, 0.14);
}

.btn:focus-visible,
.sidebar-link:focus-visible,
.icon-button:focus-visible,
.user-menu:focus-visible,
.profile-card:focus-visible,
.icon-text-button:focus-visible,
.detail-link-button:focus-visible,
.detail-related-item:focus-visible,
.report-action-btn:focus-visible,
.quick-action-card:focus-visible,
.pagination-btn:focus-visible {
  outline: 2px solid rgba(20, 54, 66, 0.35);
  outline-offset: 2px;
}

.reports-shell,
.reports-summary-grid,
.reports-chart-grid,
.reports-table-grid {
  display: grid;
}

.reports-shell {
  grid-column: 1 / -1;
  gap: 1rem;
}

.reports-toolbar,
.report-panel,
.report-card {
  border-radius: 1.2rem;
}

.reports-toolbar,
.reports-toolbar-actions,
.report-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.reports-toolbar {
  padding: 1.15rem 1.25rem;
}

.reports-toolbar strong,
.report-card strong,
.report-panel-head strong,
.report-table th {
  color: #143642;
}

.reports-toolbar span,
.report-card span,
.report-card small,
.report-panel-head span,
.report-table td {
  color: #5f6f76;
}

.reports-summary-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}

.report-card {
  padding: 1.1rem 1.15rem;
  display: grid;
  gap: 0.35rem;
}

.report-card strong {
  font-size: 1.55rem;
}

.reports-chart-grid,
.reports-table-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.report-panel {
  background: rgba(255, 255, 255, 0.76);
  padding: 1.15rem;
  display: grid;
  gap: 1rem;
}

.report-panel-wide {
  grid-column: span 2;
}

.report-chart-box {
  min-height: 320px;
}

.report-chart-box.compact {
  min-height: 280px;
}

.report-table-shell {
  overflow: auto;
  border-radius: 1rem;
  border: 1px solid rgba(20, 54, 66, 0.08);
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 620px;
  background: rgba(255, 255, 255, 0.72);
}

.report-table th,
.report-table td {
  padding: 0.9rem 0.95rem;
  text-align: right;
  border-bottom: 1px solid rgba(20, 54, 66, 0.08);
  white-space: nowrap;
}

.report-table thead {
  background: rgba(20, 54, 66, 0.05);
}

.report-table tbody tr:last-child td {
  border-bottom: 0;
}

.report-action-btn {
  border: 0;
  border-radius: 999px;
  background: rgba(20, 54, 66, 0.08);
  color: #143642;
  padding: 0.45rem 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.profile-shell,
.profile-grid,
.profile-hero,
.profile-hero-main,
.profile-badges,
.profile-facts,
.profile-form-grid,
.permission-list {
  display: grid;
}

.profile-shell {
  grid-column: 1 / -1;
  gap: 1rem;
}

.profile-hero,
.profile-card-panel {
  border-radius: 1.25rem;
  padding: 1.2rem;
}

.profile-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}

.profile-hero-main {
  grid-auto-flow: column;
  align-items: center;
  gap: 1rem;
}

.profile-avatar.xl {
  width: 4.5rem;
  height: 4.5rem;
  font-size: 1.6rem;
}

.profile-hero-copy {
  display: grid;
  gap: 0.2rem;
}

.profile-hero-copy strong,
.profile-panel-head strong,
.profile-facts strong,
.profile-role-box strong {
  color: #143642;
}

.profile-hero-copy span,
.profile-panel-head span,
.profile-facts span,
.profile-role-box span {
  color: #5f6f76;
}

.profile-hero-copy b {
  color: #0f766e;
  font-weight: 700;
}

.profile-badges {
  grid-auto-flow: column;
  gap: 0.65rem;
}

.profile-badge,
.permission-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.55rem 0.85rem;
  border-radius: 999px;
  background: rgba(20, 54, 66, 0.08);
  color: #143642;
  font-size: 0.85rem;
  font-weight: 600;
}

.profile-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.profile-panel-head {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
  margin-bottom: 1rem;
}

.profile-facts {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
}

.profile-facts div,
.profile-role-box {
  background: rgba(20, 54, 66, 0.05);
  border-radius: 1rem;
  padding: 0.85rem 1rem;
}

.profile-facts div {
  display: grid;
  gap: 0.2rem;
}

.profile-form {
  display: grid;
  gap: 1rem;
}

.profile-form-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
}

.profile-form-grid.single {
  grid-template-columns: 1fr;
}

.profile-form-grid label {
  display: grid;
  gap: 0.4rem;
  color: #143642;
  font-weight: 600;
}

.profile-form-grid input,
.profile-form-grid select {
  width: 100%;
  border: 1px solid rgba(20, 54, 66, 0.14);
  border-radius: 0.95rem;
  padding: 0.9rem 1rem;
  background: rgba(255, 255, 255, 0.9);
}

.profile-form-grid input:focus,
.profile-form-grid select:focus {
  outline: none;
  border-color: #143642;
  box-shadow: 0 0 0 3px rgba(20, 54, 66, 0.1);
}

.profile-alert {
  border-radius: 0.95rem;
  padding: 0.85rem 1rem;
  font-size: 0.9rem;
  font-weight: 600;
}

.profile-alert.success {
  background: rgba(44, 182, 125, 0.15);
  color: #177245;
}

.profile-alert.error {
  background: rgba(231, 111, 81, 0.14);
  color: #b34124;
}

.profile-role-box {
  display: grid;
  gap: 0.2rem;
  margin-bottom: 1rem;
}

.permission-list {
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 0.75rem;
}

.permission-pill.muted {
  background: rgba(20, 54, 66, 0.05);
  color: #5f6f76;
}

.kpi-card.is-clickable,
.chart-panel.is-clickable,
.overview-list-button {
  cursor: pointer;
}

.kpi-card.is-clickable,
.chart-panel.is-clickable,
.overview-list-button {
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    background 0.2s ease;
}

.kpi-card.is-clickable,
.chart-panel.is-clickable {
  outline: none;
}

.kpi-card.is-clickable:hover,
.kpi-card.is-clickable:focus-visible,
.chart-panel.is-clickable:hover,
.chart-panel.is-clickable:focus-visible,
.overview-list-button:hover,
.overview-list-button:focus-visible {
  transform: translateY(-2px);
  box-shadow: 0 18px 40px rgba(20, 54, 66, 0.14);
}

.overview-list-button {
  width: 100%;
  border: 0;
  background: rgba(20, 54, 66, 0.05);
  border-radius: 0.9rem;
  padding: 0.8rem 0.9rem;
  display: grid;
  gap: 0.2rem;
  text-align: right;
  color: inherit;
}

.overview-list-button strong {
  color: #143642;
}

.overview-list-button span {
  color: #5f6f76;
}

@media (max-width: 1100px) {
  .calendar-weekdays,
  .calendar-grid,
  .calendar-week,
  .calendar-day-summary,
  .calendar-day-layout,
  .detail-layout,
  .detail-facts-grid,
  .detail-metrics-grid,
  .quick-actions-grid,
  .reports-summary-grid,
  .reports-chart-grid,
  .reports-table-grid,
  .profile-grid,
  .profile-facts,
  .profile-form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .report-panel-wide {
    grid-column: auto;
  }
}

@media (max-width: 760px) {
  .calendar-weekdays,
  .calendar-grid,
  .calendar-week,
  .calendar-day-summary,
  .calendar-day-layout,
  .detail-layout,
  .detail-facts-grid,
  .detail-metrics-grid,
  .quick-actions-grid,
  .reports-summary-grid,
  .reports-chart-grid,
  .reports-table-grid,
  .profile-grid,
  .profile-facts,
  .profile-form-grid,
  .profile-form-grid.single {
    grid-template-columns: 1fr;
  }

  .calendar-cell {
    min-height: 8.5rem;
  }

  .calendar-toolbar-actions {
    margin-inline-start: 0;
  }

  .reports-toolbar,
  .reports-toolbar-actions {
    width: 100%;
  }

  .profile-hero,
  .profile-hero-main {
    display: grid;
  }

  .profile-badges {
    grid-auto-flow: row;
  }

  .detail-badge-list {
    grid-auto-flow: row;
  }
}

/* ==========================
   Channels
========================== */

.channels-page {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

/* ==========================
   Grid
========================== */

.channels-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 1.75rem;
}

.channel-card {
  background: #fff;
  border: 1px solid #ece8df;
  border-radius: 20px;
  padding: 1.6rem;
  transition: 0.25s ease;
}

.channel-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.08);
}

/* ==========================
   Header
========================== */

.channel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1.2rem;
}

.channel-title-section {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.channel-logo {
  width: 62px;
  height: 62px;
  border-radius: 16px;
  background: linear-gradient(135deg, #12b981, #3b82f6);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: white;
  flex-shrink: 0;
}

.channel-details h3 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 700;
  color: #1e293b;
}

.last-sync {
  margin-top: 0.35rem;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: #7c8697;
  font-size: 0.95rem;
}

.sync-icon {
  color: #0f9d8b;
  font-size: 0.9rem;
}

/* ==========================
   Status
========================== */

.status-badge {
  padding: 0.35rem 0.9rem;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 600;
}

.status-badge.connected {
  background: #0f9d8b;
  color: white;
}

.status-badge.error {
  background: #ef4444;
  color: white;
}

.status-badge.disconnected {
  background: #f5f5f5;
  color: #666;
  border: 1px solid #ddd;
}

/* ==========================
   Divider
========================== */

.divider {
  height: 1px;
  background: #ebe7df;
  margin: 1.35rem 0;
}

/* ==========================
   Stats
========================== */

.channel-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  text-align: center;
}

.stat-box {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.stat-box .label {
  color: #8a93a5;
  font-size: 0.9rem;
}

.stat-box strong {
  font-size: 1.35rem;
  color: #1f2937;
}

.stat-box .success {
  color: #0f9d8b;
}

/* ==========================
   Actions
========================== */

.channel-actions {
  display: flex;
  gap: 0.85rem;
}

.channel-actions button {
  flex: 1;
}

.outline-btn {
  height: 44px;
  border-radius: 10px;
  background: white;
  border: 1px solid #ddd4c7;
  cursor: pointer;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.95rem;
  font-weight: 600;
  transition: 0.2s;
}

.outline-btn:hover {
  background: #f8f8f8;
  border-color: #0f9d8b;
  color: #0f9d8b;
}

/* ==========================
   Performance Section
========================== */

.performance-card {
  background: white;
  border: 1px solid #ece8df;
  border-radius: 22px;
  padding: 2rem;
}

.performance-card h2 {
  margin: 0 0 2rem;
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
}

.performance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}

.performance-item {
  background: #fafafa;
  border-radius: 18px;
  padding: 1.4rem;
  transition: 0.2s;
}

.performance-item:hover {
  background: #f3f3f3;
}

.performance-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.3rem;
}

.performance-name {
  font-weight: 700;
  font-size: 1.1rem;
  color: #1f2937;
}

.performance-logo {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: linear-gradient(135deg, #12b981, #3b82f6);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.performance-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.8rem;
  color: #6b7280;
}

.performance-row strong {
  color: #1f2937;
}

.performance-row .success {
  color: #0f9d8b;
}

/* ==========================
   Empty
========================== */

.empty-state {
  text-align: center;
  padding: 4rem 2rem;
  border-radius: 20px;
  background: white;
  border: 1px solid #ece8df;
}

.empty-state h3 {
  margin-bottom: 0.6rem;
  color: #1f2937;
}

.empty-state p {
  color: #777;
}

/* ==========================
   Responsive
========================== */

@media (max-width: 1100px) {
  .channels-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .channels-grid {
    grid-template-columns: 1fr;
  }

  .channel-header {
    flex-direction: column;
    gap: 1rem;
  }

  .channel-title-section {
    width: 100%;
    justify-content: space-between;
  }

  .channel-stats {
    grid-template-columns: 1fr;
    text-align: right;
  }

  .channel-actions {
    flex-direction: column;
  }

  .performance-grid {
    grid-template-columns: 1fr;
  }
}

/* =====================================================
   Messages Layout
===================================================== */

.messages-page {
  display: grid;
  grid-template-columns: 340px 1fr;
  gap: 24px;
  height: calc(100vh - 220px);
}

/* =====================================================
   Sidebar
===================================================== */

.messages-sidebar {
  display: flex;
  flex-direction: column;
  overflow: hidden;

  background: #fff;
  border: 1px solid #e9e6df;
  border-radius: 22px;
}

.sidebar-header {
  padding: 22px;
  border-bottom: 1px solid #ececec;
}

.sidebar-header h2 {
  margin: 0 0 18px;
  font-size: 1.45rem;
  font-weight: 700;
  color: #222;
}

/* =====================================================
   Search
===================================================== */

.search-box input {
  width: 100%;
  height: 46px;

  padding: 0 18px;

  border: 1px solid #ddd;
  border-radius: 12px;

  background: #fafafa;

  outline: none;
  transition: 0.2s;
}

.search-box input:focus {
  border-color: var(--primary-color);
  background: white;
}

/* =====================================================
   Conversation List
===================================================== */

.conversation-list {
  flex: 1;
  overflow-y: auto;
}

.conversation-card {
  padding: 18px 22px;

  border-bottom: 1px solid #efefef;

  cursor: pointer;
  transition: 0.2s;
}

.conversation-card:hover {
  background: #fafafa;
}

.conversation-card.active {
  background: rgba(34, 197, 94, 0.08);
}

.conversation-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
}

.conversation-top h4 {
  margin: 0;
  font-size: 1rem;
  color: #222;
}

.conversation-top small {
  display: block;
  margin-top: 6px;
  color: #777;
  font-size: 0.82rem;
}

/* =====================================================
   Channel Badge
===================================================== */

.channel-badge {
  padding: 6px 12px;

  border-radius: 100px;

  font-size: 0.75rem;
  font-weight: 600;

  color: white;
}

.channel-badge.airbnb {
  background: #ff385c;
}

.channel-badge.booking {
  background: #0a6cff;
}

.channel-badge.direct {
  background: #16a34a;
}

.channel-badge.agoda {
  background: #7c3aed;
}

/* =====================================================
   Chat Panel
===================================================== */

.chat-panel {
  display: flex;
  flex-direction: column;

  overflow: hidden;

  background: white;

  border: 1px solid #e9e6df;
  border-radius: 22px;
}

/* =====================================================
   Header
===================================================== */

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;

  padding: 22px;

  border-bottom: 1px solid #ececec;
}

.chat-header h3 {
  margin: 0;
  font-size: 1.15rem;
}

.chat-header small {
  color: #777;
}

/* =====================================================
   Messages
===================================================== */

.chat-messages {
  flex: 1;

  overflow-y: auto;

  padding: 28px;

  display: flex;
  flex-direction: column;
  gap: 18px;

  background: #fcfcfc;
}

.message-row {
  display: flex;
  flex-direction: column;
}

.message-row.host {
  align-items: flex-start;
}

.message-row.guest {
  align-items: flex-end;
}

/* =====================================================
   Bubble
===================================================== */

.message-bubble {
  max-width: 420px;

  padding: 16px 18px;

  border-radius: 18px;

  line-height: 1.6;
}

.message-row.host .message-bubble {
  background: #efefef;
  color: #222;
}

.message-row.guest .message-bubble {
  background: linear-gradient(135deg, #0ea5e9, #14b8a6);
  color: white;
}

.message-bubble p {
  margin: 0;
}

.message-time {
  display: block;
  margin-top: 10px;
  font-size: 0.72rem;
  opacity: 0.75;
}

/* =====================================================
   Delete
===================================================== */

.delete-message {
  margin-top: 6px;

  border: none;
  background: none;

  color: #d33;
  cursor: pointer;

  font-size: 0.82rem;
}

/* =====================================================
   AI Suggestions
===================================================== */

.ai-suggestions {
  padding: 18px 22px;

  border-top: 1px solid #ececec;

  background: #fafafa;
}

.ai-title {
  font-weight: 600;
  margin-bottom: 14px;
}

.suggestion-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.suggestion-chip {
  border: 1px solid #ddd;
  background: white;

  padding: 8px 16px;

  border-radius: 999px;

  cursor: pointer;
  transition: 0.2s;
}

.suggestion-chip:hover {
  border-color: var(--primary-color);
  color: var(--primary-color);
}

/* =====================================================
   Input
===================================================== */

.chat-input {
  display: flex;
  gap: 16px;

  padding: 22px;

  border-top: 1px solid #ececec;
}

.chat-input textarea {
  flex: 1;

  resize: none;

  min-height: 72px;

  border: 1px solid #ddd;

  border-radius: 14px;

  padding: 14px 16px;

  outline: none;

  font-family: inherit;
}

.chat-input textarea:focus {
  border-color: var(--primary-color);
}

.send-btn {
  width: 60px;
  height: 60px;

  border: none;

  border-radius: 14px;

  cursor: pointer;

  color: white;

  font-size: 22px;

  background: linear-gradient(135deg, #16a34a, #0f766e);

  transition: 0.2s;
}

.send-btn:hover {
  transform: translateY(-2px);
}

/* =====================================================
   Empty States
===================================================== */

.empty-chat,
.empty-conversations,
.no-chat {
  margin: auto;
  text-align: center;
  color: #888;
}

/* =====================================================
   Scrollbar
===================================================== */

.chat-messages::-webkit-scrollbar,
.conversation-list::-webkit-scrollbar {
  width: 6px;
}

.chat-messages::-webkit-scrollbar-thumb,
.conversation-list::-webkit-scrollbar-thumb {
  background: #d9d9d9;
  border-radius: 20px;
}

/* =====================================================
   Responsive
===================================================== */

@media (max-width: 1000px) {
  .messages-page {
    grid-template-columns: 1fr;
    height: auto;
  }

  .messages-sidebar {
    height: 320px;
  }
}

@media (max-width: 700px) {
  .chat-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .chat-input {
    flex-direction: column;
  }

  .send-btn {
    width: 100%;
    height: 50px;
  }

  .message-bubble {
    max-width: 90%;
  }
}

/* ===========================
   Units Grid
=========================== */

.units-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 24px;
  margin-top: 24px;
}

/* ===========================
   Card
=========================== */

.unit-card {
  overflow: hidden;
  border-radius: 18px;
  background: #fff;
  border: 1px solid #ececec;
  transition: 0.3s ease;
}

.unit-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 18px 40px rgba(0, 0, 0, 0.08);
}

/* ===========================
   Image
=========================== */

.unit-card-image {
  position: relative;
  height: 165px;
  background: #efede5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.unit-placeholder {
  color: #b7b7c3;
  opacity: 0.8;
}

/* ===========================
   Status Badge
=========================== */

.unit-status {
  position: absolute;
  top: 16px;
  right: 16px;
  color: white;
  font-size: 13px;
  font-weight: 700;
  padding: 6px 14px;
  border-radius: 8px;
}

.status-available {
  background: #00897b;
}

.status-occupied {
  background: #3b82f6;
}

.status-cleaning {
  background: #26c6da;
}

.status-maintenance {
  background: #ff9800;
}

.status-blocked {
  background: #ef4444;
}

/* ===========================
   Body
=========================== */

.unit-card-body {
  padding: 20px;
}

.unit-property {
  color: #00838f;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}

.unit-name {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: #222;
}

/* ===========================
   Meta
=========================== */

.unit-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin: 18px 0;
  color: #667085;
  font-size: 14px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* ===========================
   Footer
=========================== */

.unit-footer {
  border-top: 1px solid #ececec;
  padding-top: 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.unit-price small {
  display: block;
  color: #888;
  font-size: 13px;
  margin-bottom: 5px;
}

.unit-price strong {
  display: block;
  color: #222;
  font-size: 24px;
  font-weight: 700;
}

/* ===========================
   Actions
=========================== */

.unit-actions {
  display: flex;
  gap: 8px;
}

.icon-btn {
  width: 38px;
  height: 38px;
  border: none;
  background: transparent;
  border-radius: 10px;
  color: #666;
  cursor: pointer;
  transition: 0.25s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-btn:hover {
  background: #f3f4f6;
  color: #009688;
}

.icon-btn.danger:hover {
  background: #fee2e2;
  color: #ef4444;
}

/* ===========================
   Responsive
=========================== */

@media (max-width: 900px) {
  .units-grid {
    grid-template-columns: 1fr;
  }

  .unit-name {
    font-size: 22px;
  }

  .unit-footer {
    flex-direction: column;
    gap: 16px;
    align-items: flex-start;
  }

  .unit-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
