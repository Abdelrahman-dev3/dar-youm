<script setup>
import { RouterLink } from 'vue-router'
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  Sparkles,
  Globe,
  Shield,
  TrendingUp,
  Users,
  Clock,
  DollarSign,
  MessageSquare,
  BarChart3,
  Zap,
  Bell,
  UserPlus,
  Building2,
  Settings,
  Crown,
  Calculator,
  ClipboardCheck,
  Wrench,
  Brain,
  Send,
  MapPin,
  Mail,
  Phone,
} from 'lucide-vue-next'

const partners = [
  { name: 'Airbnb' },
  { name: 'Booking.com' },
  { name: 'Expedia' },
  { name: 'Agoda' },
  { name: 'Vrbo' },
  { name: 'Hotels.com' },
  { name: 'Almatar' },
  { name: 'Almosafer' },
]

const features = [
  {
    icon: Sparkles,
    title: 'ذكاء اصطناعي متقدم',
    description: 'رؤى وتوصيات ذكية لتحسين الأداء',
    color: 'purple',
  },
  {
    icon: Globe,
    title: 'مزامنة مع جميع المنصات',
    description: 'ربط تلقائي مع Airbnb وBooking.com وغيرها',
    color: 'blue',
  },
  {
    icon: TrendingUp,
    title: 'تحليلات شاملة',
    description: 'تقارير مفصلة عن الأداء والإيرادات',
    color: 'green',
  },
  {
    icon: DollarSign,
    title: 'إدارة مالية متكاملة',
    description: 'متابعة الإيرادات والمدفوعات بدقة',
    color: 'yellow',
  },
  {
    icon: MessageSquare,
    title: 'رسائل موحدة',
    description: 'صندوق وارد واحد لجميع قنوات التواصل',
    color: 'indigo',
  },
  {
    icon: Users,
    title: 'إدارة الفرق',
    description: 'صلاحيات مخصصة لكل عضو في الفريق',
    color: 'pink',
  },
  {
    icon: Clock,
    title: 'أتمتة العمليات',
    description: 'توفير الوقت من خلال المهام التلقائية',
    color: 'teal',
  },
  {
    icon: Shield,
    title: 'أمان عالي',
    description: 'حماية بياناتك بأعلى معايير الأمان',
    color: 'red',
  },
  {
    icon: BarChart3,
    title: 'تقارير مخصصة',
    description: 'إنشاء تقارير حسب احتياجاتك',
    color: 'cyan',
  },
  {
    icon: Zap,
    title: 'أداء سريع',
    description: 'واجهة سريعة وسلسة',
    color: 'amber',
  },
  {
    icon: CheckCircle2,
    title: 'سهولة الاستخدام',
    description: 'واجهة بسيطة وسهلة التعلم',
    color: 'lime',
  },
  {
    icon: Bell,
    title: 'إشعارات فورية',
    description: 'تنبيهات لحظية لجميع الأحداث المهمة',
    color: 'violet',
  },
]

const steps = [
  {
    icon: UserPlus,
    number: '1',
    title: 'سجّل حسابك مجانا',
    description: 'أنشئ حسابك في دقائق واحصل على 14 يوم تجربة مجانية',
  },
  {
    icon: Building2,
    number: '2',
    title: 'أضف عقاراتك ووحداتك',
    description: 'أدخل بيانات العقارات والوحدات مع الصور والتفاصيل',
  },
  {
    icon: Settings,
    number: '3',
    title: 'اربط منصات الحجز',
    description: 'قم بالربط التلقائي مع Airbnb وBooking.com وغيرها',
  },
  {
    icon: TrendingUp,
    number: '4',
    title: 'راقب الأداء وحسّن الإيرادات',
    description: 'تابع التقارير والتحليلات الذكية لتحسين الإشغال',
  },
]

const plans = [
  {
    name: 'البداية',
    price: '299',
    description: 'مثالي للملاك الأفراد',
    properties: 'حتى 3 عقارات',
    popular: false,
    features: [
      'حجوزات غير محدودة',
      'ربط مع 3 منصات حجز',
      'تقارير أساسية',
      'دعم فني عبر البريد',
      'تطبيق الجوال',
    ],
  },
  {
    name: 'المحترف',
    price: '599',
    description: 'الأكثر شعبية للمحترفين',
    properties: 'حتى 10 عقارات',
    popular: true,
    features: [
      'كل مميزات البداية',
      'ربط مع جميع منصات الحجز',
      'تقارير متقدمة + VAT',
      'ذكاء اصطناعي للتسعير',
      'دعم فني ذو أولوية',
      'إدارة التنظيف والصيانة',
    ],
  },
  {
    name: 'الأعمال',
    price: '999',
    description: 'للشركات والمحافظ الكبيرة',
    properties: 'حتى 25 عقار',
    popular: false,
    features: [
      'كل مميزات المحترف',
      'تقارير الملاك المخصصة',
      'أتمتة كاملة للعمليات',
      'مدير حساب مخصص',
      'تدريب مباشر للفريق',
      'تكامل مخصص',
    ],
  },
  {
    name: 'المؤسسات',
    price: 'مخصص',
    description: 'حلول متكاملة للمؤسسات',
    properties: '50+ عقار',
    popular: false,
    features: [
      'كل مميزات الأعمال',
      'حلول مخصصة حسب الطلب',
      'خوادم مخصصة',
      'SLA مضمون 99.9%',
      'دعم فني 24/7',
      'استشارات عقارية شهرية',
    ],
  },
]

const roles = [
  {
    icon: Crown,
    title: 'المدير التنفيذي',
    color: 'role-primary',
    benefits: [
      'نظرة شاملة على الأداء المالي',
      'تقارير تحليلية متقدمة',
      'مؤشرات الأداء الرئيسية (KPIs)',
      'توقعات الإيرادات والإشغال',
    ],
  },
  {
    icon: Users,
    title: 'مدير العقارات',
    color: 'role-secondary',
    benefits: [
      'إدارة الحجوزات والضيوف',
      'جدولة التنظيف والصيانة',
      'رسائل موحدة من جميع القنوات',
      'متابعة العمليات اليومية',
    ],
  },
  {
    icon: DollarSign,
    title: 'الملاك',
    color: 'role-accent',
    benefits: [
      'كشوف حساب شهرية تلقائية',
      'تتبع الإيرادات والمصروفات',
      'تقارير أداء الوحدات',
      'شفافية كاملة في العمليات',
    ],
  },
  {
    icon: Calculator,
    title: 'المحاسب',
    color: 'role-mix',
    benefits: [
      'تسوية مالية دقيقة',
      'تقارير ضريبة القيمة المضافة',
      'أرصدة الملاك والعمولات',
      'تصدير البيانات المالية',
    ],
  },
  {
    icon: ClipboardCheck,
    title: 'فريق التنظيف',
    color: 'role-cleaning',
    benefits: [
      'قائمة مهام يومية واضحة',
      'جدول زمني للوحدات',
      'تأكيد إتمام التنظيف',
      'تحميل صور قبل وبعد',
    ],
  },
  {
    icon: Wrench,
    title: 'فريق الصيانة',
    color: 'role-maintenance',
    benefits: [
      'تذاكر الصيانة المفتوحة',
      'مستوى الأولوية والاستعجال',
      'تتبع الوقت والتكاليف',
      'إضافة ملاحظات وصور',
    ],
  },
]

const aiStats = [
  { icon: TrendingUp, text: '+15% زيادة متوقعة' },
  { icon: Brain, text: 'يتعلم من أنماط عملك' },
]

const finalBenefits = [
  'تجربة مجانية 14 يوم بدون الحاجة لبطاقة ائتمانية',
  'دعم فني متكامل باللغتين العربية والإنجليزية',
  'تدريب شامل لفريقك مع مدير نجاح مخصص',
  'ترحيل بياناتك الحالية بدون تكلفة إضافية',
]

const footerLinks = {
  quick: ['عن داريوم', 'المميزات', 'الباقات والأسعار', 'المدونة'],
  support: ['مركز المساعدة', 'اتصل بنا', 'سياسة الخصوصية', 'شروط الاستخدام'],
}
</script>

<template>
  <main class="next-page" dir="rtl">
    <section id="home" class="next-hero">
      <nav class="next-nav glass">
        <div class="container nav-inner">
          <RouterLink to="/" class="logo-link">
            <img src="/daryum-logo.png" alt="داريوم" />
          </RouterLink>

          <div class="nav-links">
            <a href="#home">الرئيسية</a>
            <a href="#integrations">عن داريوم</a>
            <a href="#features">المميزات</a>
            <a href="#how-it-works">كيف يعمل</a>
            <a href="#pricing">الباقات</a>
            <a href="#roles">الأدوار</a>
            <a href="#ai">الذكاء الاصطناعي</a>
            <a href="#start">ابدأ الآن</a>
            <a href="#contact">اتصل بنا</a>
          </div>

          <div class="nav-cta">
            <RouterLink class="btn ghost" to="/login">تسجيل الدخول</RouterLink>
            <RouterLink class="btn gradient text-white" to="/register">
              ابدأ مجانا
              <ArrowLeft :size="18" />
            </RouterLink>
          </div>
        </div>
      </nav>

      <div class="hero-bg" aria-hidden="true">
        <span class="blur-one"></span>
        <span class="blur-two"></span>
        <span class="blur-three"></span>
      </div>

      <div class="container hero-grid">
        <div class="hero-copy animate-up">
          <div class="pill">
            <span></span>
            منصة سعودية رائدة في إدارة العقارات
          </div>

          <h1>
            <span class="text-gradient">المنصة الشاملة</span>
            <br />
            <strong>لإدارة عقاراتك المؤجرة</strong>
          </h1>

          <p>
            أدر جميع عقاراتك ووحداتك من لوحة واحدة. مزامنة فورية للحجوزات والأسعار
            والرسائل مع جميع منصات الحجز العالمية، ورؤى ذكية لتحسين الإشغال والعائد.
          </p>

          <div class="quick-list">
            <span><CheckCircle2 :size="20" /> بدون بطاقة ائتمان</span>
            <span><CheckCircle2 :size="20" /> إلغاء مجاني</span>
            <span><CheckCircle2 :size="20" /> دعم 24/7</span>
          </div>

          <div class="hero-actions">
            <RouterLink class="btn hero-primary gradient text-white" to="/register">
              ابدأ تجربتك المجانية
              <ArrowLeft :size="20" />
            </RouterLink>
            <button class="btn outline" type="button">
              <Play :size="20" />
              شاهد العرض التوضيحي
            </button>
          </div>

          <div class="trust-strip">
            <div><strong class="text-gradient">500+</strong><span>عقار مدار</span></div>
            <i></i>
            <div><strong class="text-gradient">98%</strong><span>رضا العملاء</span></div>
            <i></i>
            <div><strong class="text-gradient">24/7</strong><span>دعم فني</span></div>
          </div>
        </div>

        <div class="hero-visual animate-up delay">
          <div class="dashboard-preview glass">
            <div class="preview-head">
              <div class="avatar gradient"></div>
              <div>
                <strong>أحمد الشمري</strong>
                <span>42 عقار · 156 وحدة</span>
              </div>
              <div class="window-dots"><i></i><i></i><i></i></div>
            </div>

            <div class="preview-kpis">
              <div class="glass-dark">
                <span>الإيرادات الشهرية</span>
                <strong class="text-gradient">2.48M ر.س</strong>
                <small>↑ 12.5%</small>
              </div>
              <div class="glass-dark">
                <span>معدل الإشغال</span>
                <strong class="text-gradient">84.2%</strong>
                <small>↑ 5.8%</small>
              </div>
            </div>

            <div class="glass-dark chart-card">
              <span>اتجاه الإيرادات</span>
              <div class="bars">
                <i style="height: 40%"></i>
                <i style="height: 55%"></i>
                <i style="height: 45%"></i>
                <i style="height: 70%"></i>
                <i style="height: 60%"></i>
                <i style="height: 80%"></i>
                <i style="height: 90%"></i>
              </div>
            </div>
          </div>

          <div class="float-badge glass">
            <span></span>
            مزامنة مباشرة
          </div>
        </div>
      </div>
    </section>

    <section id="integrations" class="section-block integrations-section">
      <div class="container">
        <div class="section-heading">
          <div class="pill muted">
            <span></span>
            تكاملات متقدمة
          </div>
          <h2>متكامل مع أشهر منصات الحجز</h2>
          <p>مزامنة تلقائية فورية مع جميع قنوات الحجز العالمية والسعودية</p>
        </div>

        <div class="partners-grid">
          <article
            v-for="(partner, index) in partners"
            :key="partner.name"
            class="partner-card glass"
            :style="{ animationDelay: `${index * 90}ms` }"
          >
            <strong>{{ partner.name }}</strong>
          </article>
        </div>

        <p class="integrations-note">
          وأكثر من <strong>20+ منصة</strong> أخرى
        </p>
      </div>
    </section>

    <section id="features" class="section-block platform-features">
      <div class="container">
        <div class="section-heading">
          <div class="pill muted">
            <span></span>
            مميزات المنصة
          </div>
          <h2>
            <span class="text-gradient">منصة شاملة</span>
            <br />
            <span>لكل احتياجاتك</span>
          </h2>
          <p>
            كل ما تحتاجه لإدارة عقاراتك المؤجرة بكفاءة واحترافية في مكان واحد
          </p>
        </div>

        <div class="feature-grid feature-grid-12">
          <article
            v-for="(feature, index) in features"
            :key="feature.title"
            class="feature-card glass"
            :style="{ animationDelay: `${index * 80}ms` }"
          >
            <div class="feature-icon" :class="feature.color">
              <component :is="feature.icon" :size="26" />
            </div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="how-it-works" class="section-block how-section">
      <div class="container">
        <div class="section-heading">
          <div class="pill muted">
            <span></span>
            كيف يعمل
          </div>
          <h2>
            <span>ابدأ في دقائق</span>
            <br />
            <span class="text-gradient">بخطوات بسيطة</span>
          </h2>
          <p>
            اتبع هذه الخطوات السهلة وابدأ في إدارة عقاراتك بكفاءة
          </p>
        </div>

        <div class="timeline-grid">
          <div class="timeline-line"></div>
          <article
            v-for="(step, index) in steps"
            :key="step.title"
            class="timeline-card glass"
            :style="{ animationDelay: `${index * 130}ms` }"
          >
            <div class="step-number">{{ step.number }}</div>
            <div class="step-icon">
              <component :is="step.icon" :size="30" />
            </div>
            <h3>{{ step.title }}</h3>
            <p>{{ step.description }}</p>
          </article>
        </div>
      </div>
    </section>

    <section id="pricing" class="section-block pricing-section">
      <div class="pricing-bg" aria-hidden="true"></div>

      <div class="container">
        <div class="section-heading">
          <h2>
            باقات
            <span class="text-gradient">التسعير</span>
          </h2>
          <p>اختر الباقة المناسبة لحجم محفظتك العقارية</p>
        </div>

        <div class="pricing-grid">
          <article
            v-for="(plan, index) in plans"
            :key="plan.name"
            class="pricing-card glass"
            :class="{ popular: plan.popular }"
            :style="{ animationDelay: `${index * 100}ms` }"
          >
            <div v-if="plan.popular" class="popular-badge gradient text-white">
              <Sparkles :size="16" />
              الأكثر شعبية
            </div>

            <div class="plan-head">
              <h3>{{ plan.name }}</h3>
              <p>{{ plan.description }}</p>
              <div class="plan-price">
                <strong class="text-gradient">{{ plan.price }}</strong>
                <span v-if="plan.price !== 'مخصص'">ر.س/شهر</span>
              </div>
              <small>{{ plan.properties }}</small>
            </div>

            <RouterLink
              class="btn plan-button"
              :class="plan.popular ? 'gradient text-white' : 'outline-primary'"
              to="/register"
            >
              {{ plan.price === 'مخصص' ? 'تواصل معنا' : 'ابدأ تجربتك المجانية' }}
            </RouterLink>

            <div class="plan-features">
              <div v-for="feature in plan.features" :key="feature">
                <CheckCircle2 :size="20" />
                <span>{{ feature }}</span>
              </div>
            </div>
          </article>
        </div>

        <p class="pricing-note">
          جميع الباقات تشمل <strong>14 يوم تجربة مجانية</strong> بدون الحاجة لبطاقة ائتمان
        </p>
      </div>
    </section>

    <section id="roles" class="section-block roles-section">
      <div class="container">
        <div class="section-heading">
          <div class="pill muted">
            <span></span>
            حل لكل دور
          </div>
          <h2>
            <span>مصمم خصيصاً</span>
            <br />
            <span class="text-gradient">لكل عضو في فريقك</span>
          </h2>
          <p>
            واجهات مخصصة وصلاحيات دقيقة لكل دور في عملية إدارة العقارات
          </p>
        </div>

        <div class="roles-grid">
          <article
            v-for="(role, index) in roles"
            :key="role.title"
            class="role-card glass"
            :style="{ animationDelay: `${index * 120}ms` }"
          >
            <div class="role-icon" :class="role.color">
              <component :is="role.icon" :size="30" />
            </div>
            <h3>{{ role.title }}</h3>
            <ul>
              <li v-for="benefit in role.benefits" :key="benefit">
                <CheckCircle2 :size="20" />
                <span>{{ benefit }}</span>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section id="ai" class="ai-section">
      <div class="container">
        <article class="ai-card glass">
          <div class="ai-bg" aria-hidden="true"></div>
          <div class="ai-content">
            <div class="ai-copy">
              <div class="ai-pill gradient text-white">
                <Sparkles :size="14" />
                مدعوم بالذكاء الاصطناعي
              </div>
              <h2>
                <span>مساعدك الذكي</span>
                <br />
                <span class="text-gradient">لتحقيق أقصى إيراد</span>
              </h2>
              <p>
                يحلل النظام آلاف البيانات يومياً ليقدم لك توصيات تسعير ديناميكية،
                ويكتشف فجوات الإشغال، ويقترح ردوداً ذكية على ضيوفك تلقائياً.
              </p>

              <div class="ai-stats">
                <div v-for="stat in aiStats" :key="stat.text">
                  <component :is="stat.icon" :size="18" />
                  <span>{{ stat.text }}</span>
                </div>
              </div>
            </div>

            <div class="ai-visual">
              <div class="brain-orb glass-dark">
                <Brain :size="56" />
                <i></i>
                <b></b>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>

    <section id="start" class="final-cta">
      <div class="container final-inner">
        <div class="final-copy">
          <h2>ابدأ في إدارة عقاراتك بذكاء اليوم</h2>
          <p>انضم لمئات المشغلين السعوديين الذين يديرون محافظهم العقارية باحترافية</p>

          <div class="final-actions">
            <RouterLink class="btn final-primary" to="/register">
              ابدأ تجربة مجانية الآن
              <ArrowLeft :size="20" />
            </RouterLink>
            <RouterLink class="btn final-outline" to="/login">
              تحدث مع فريق المبيعات
            </RouterLink>
          </div>
        </div>

        <div class="final-benefits">
          <div v-for="benefit in finalBenefits" :key="benefit">
            <CheckCircle2 :size="20" />
            <span>{{ benefit }}</span>
          </div>
        </div>
      </div>
    </section>

    <footer id="contact" class="site-footer">
      <div class="container">
        <section class="newsletter glass-dark">
          <div>
            <h3>اشترك في نشرتنا البريدية</h3>
            <p>احصل على آخر التحديثات والعروض الحصرية</p>
          </div>
          <form class="newsletter-form">
            <input type="email" placeholder="أدخل بريدك الإلكتروني" />
            <button class="btn gradient-accent" type="button">
              <Send :size="20" />
              اشترك
            </button>
          </form>
        </section>

        <div class="footer-grid">
          <div class="footer-brand">
            <img src="/daryum-logo.png" alt="داريوم" />
            <p>منصة سعودية رائدة لإدارة العقارات المؤجرة بذكاء وكفاءة</p>
            <div class="social-links">
              <a href="#" aria-label="X">X</a>
              <a href="#" aria-label="LinkedIn">in</a>
              <a href="#" aria-label="Instagram">◎</a>
              <a href="#" aria-label="Facebook">f</a>
            </div>
          </div>

          <div>
            <h4>روابط سريعة</h4>
            <ul>
              <li v-for="link in footerLinks.quick" :key="link"><a href="#home">{{ link }}</a></li>
            </ul>
          </div>

          <div>
            <h4>الدعم</h4>
            <ul>
              <li v-for="link in footerLinks.support" :key="link"><a href="#contact">{{ link }}</a></li>
            </ul>
          </div>

          <div>
            <h4>تواصل معنا</h4>
            <ul class="contact-list">
              <li><MapPin :size="20" /><span>الرياض، المملكة العربية السعودية</span></li>
              <li><Mail :size="20" /><a href="mailto:info@daryum.sa">info@daryum.sa</a></li>
              <li><Phone :size="20" /><a href="tel:+966500000000" dir="ltr">+966 50 000 0000</a></li>
            </ul>
          </div>
        </div>

        <div class="payment-strip">
          <p>وسائل الدفع المتاحة</p>
          <div>
            <span>VISA</span>
            <span>Mastercard</span>
            <span>مدى</span>
            <span>Apple Pay</span>
            <span>tabby</span>
            <span>tamara</span>
          </div>
        </div>

        <div class="footer-bottom">
          <p>© 2026 داريوم. جميع الحقوق محفوظة</p>
          <div>
            <a href="#">سياسة الخصوصية</a>
            <a href="#">الشروط والأحكام</a>
            <a href="#">سياسة الكوكيز</a>
          </div>
        </div>
      </div>
    </footer>
  </main>
</template>
