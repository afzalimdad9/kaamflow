export const LANGUAGE_STORAGE_KEY = "kaamflow:language";

export const LANGUAGES = ["en", "ur"] as const;

export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  ur: "اردو",
};

export function isLanguage(
  value: string | null | undefined,
): value is Language {
  return value === "en" || value === "ur";
}

export const en = {
  "app.name": "KaamFlow",
  "common.loading": "Loading...",
  "common.error": "Something went wrong.",
  "common.backToWorkspace": "Back to workspace",
  "common.allBusinesses": "All businesses",
  "common.total": "Total",
  "common.status": "Status",
  "nav.workspaceTools": "Workspace tools",
  "nav.customers": "Customers",
  "nav.jobs": "Jobs",
  "nav.jobTypes": "Job types",
  "nav.workflow": "Workflow",
  "nav.payments": "Payments",
  "nav.members": "Members",
  "nav.audit": "Audit",
  "nav.files": "Files",
  "nav.reports": "Reports",
  "nav.analytics": "Analytics",
  "nav.notifications": "Notifications",
  "nav.portal": "Portal",
  "nav.languageSettings": "Language settings",
  "nav.businessWorkspace": "Business workspace",
  "notifications.title": "Notifications",
  "notifications.description": "Updates derived from workspace activity.",
  "notifications.empty": "You are all caught up.",
  "notifications.unread": "Unread",
  "notifications.markAllRead": "Mark all as read",
  "notifications.markRead": "Mark as read",
  "notifications.loading": "Loading notifications...",
  "notifications.error": "Could not load notifications.",
  "notifications.justNow": "Just now",
  "notification.job.assigned.title": "Job assigned to you",
  "notification.job.assigned.message": 'The job "{title}" was assigned to you.',
  "notification.job.created.title": "New job",
  "notification.job.created.message": 'Job "{resourceId}" was created.',
  "notification.job.ready.title": "Job ready for review",
  "notification.job.ready.message": 'Job "{title}" is ready for review.',
  "notification.job.delivered.title": "Job delivered",
  "notification.job.delivered.message": 'Job "{title}" was delivered.',
  "notification.job.overdue.title": "Job overdue",
  "notification.job.overdue.message": 'Job "{title}" was due on {dueDate}.',
  "notification.job.balance_due.title": "Payment pending",
  "notification.job.balance_due.message":
    'Job "{title}" has a balance of {amount}.',
  "notification.job.reopened.title": "Job reopened",
  "notification.job.reopened.message": 'Job "{resourceId}" was reopened.',
  "notification.payment.recorded.title": "Payment recorded",
  "notification.payment.recorded.message":
    "A payment of {amount} was recorded.",
  "notification.payment.refunded.title": "Refund recorded",
  "notification.payment.refunded.message": "A refund of {amount} was recorded.",
  "notification.customer.created.title": "Customer added",
  "notification.customer.created.message": "A customer record was created.",
  "notification.customer.updated.title": "Customer updated",
  "notification.customer.updated.message": "A customer record was updated.",
  "notification.member.added.title": "Team member added",
  "notification.member.added.message":
    "A new team member joined the workspace.",
  "notification.file.uploaded.title": "File authorization",
  "notification.file.uploaded.message":
    "A file upload was authorized for {resourceType}.",
  "notification.business.created.title": "Workspace created",
  "notification.business.created.message": "This workspace was created.",
  "notification.activity.title": "Workspace activity",
  "notification.activity.message": "Event: {action}",
  "analytics.title": "Analytics",
  "analytics.description": "Trends from your existing business reports.",
  "analytics.totalJobs": "Total jobs",
  "analytics.customers": "Customers",
  "analytics.revenue": "Revenue",
  "analytics.refunds": "Refunds",
  "analytics.outstanding": "Outstanding",
  "analytics.statusBreakdown": "Job status breakdown",
  "analytics.trends": "Workflow trends",
  "analytics.deliveryRate": "Delivery rate",
  "analytics.paymentMix": "Payment mix",
  "analytics.noData": "No report data yet.",
  "analytics.loading": "Loading analytics...",
  "analytics.error": "Could not load this report.",
  "analytics.ofTotal": "{count} of {total} jobs",
  "status.inquiry": "Inquiry",
  "status.confirmed": "Confirmed",
  "status.in_progress": "In progress",
  "status.ready": "Ready",
  "status.delivered": "Delivered",
  "status.unknown": "Unknown",
  "language.title": "Language settings",
  "language.description": "Choose the language used for interface labels.",
  "language.label": "Interface language",
  "language.current": "Current language",
  "language.note": "Business data and customer content are not translated.",
  "share.whatsApp": "Share on WhatsApp",
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationValues = Record<string, string | number>;

export const ur: Record<TranslationKey, string> = {
  "app.name": "کام فلو",
  "common.loading": "لوڈ ہو رہا ہے...",
  "common.error": "کچھ غلط ہو گیا۔",
  "common.backToWorkspace": "ورکسپیس پر واپس جائیں",
  "common.allBusinesses": "تمام کاروبار",
  "common.total": "کل",
  "common.status": "حالت",
  "nav.workspaceTools": "ورکسپیس ٹولز",
  "nav.customers": "گاہک",
  "nav.jobs": "کام",
  "nav.jobTypes": "کام کی اقسام",
  "nav.workflow": "کام کا بہاؤ",
  "nav.payments": "ادائیگیاں",
  "nav.members": "ارکان",
  "nav.audit": "آڈٹ",
  "nav.files": "فائلز",
  "nav.reports": "رپورٹس",
  "nav.analytics": "تجزیہ",
  "nav.notifications": "اطلاعات",
  "nav.portal": "پورٹل",
  "nav.languageSettings": "زبان کی ترتیبات",
  "nav.businessWorkspace": "کاروباری ورکسپیس",
  "notifications.title": "اطلاعات",
  "notifications.description":
    "ورکسپیس کی سرگرمی سے حاصل کردہ تازہ ترین معلومات۔",
  "notifications.empty": "آپ سب کچھ دیکھ چکے ہیں۔",
  "notifications.unread": "غیر پڑھیا",
  "notifications.markAllRead": "سب کو پڑھا ہوا نشان زد کریں",
  "notifications.markRead": "پڑھا ہوا نشان زد کریں",
  "notifications.loading": "اطلاعات لوڈ ہو رہی ہیں...",
  "notifications.error": "اطلاعات لوڈ نہیں ہو سکیں۔",
  "notifications.justNow": "ابھی",
  "notification.job.assigned.title": "کام آپ کو سونپا گیا",
  "notification.job.assigned.message": '"{title}" کا کام آپ کو سونپا گیا۔',
  "notification.job.created.title": "نیا کام",
  "notification.job.created.message": 'کام "{resourceId}" بنایا گیا۔',
  "notification.job.ready.title": "کام جائزے کے لیے تیار",
  "notification.job.ready.message": 'کام "{title}" جائزے کے لیے تیار ہے۔',
  "notification.job.delivered.title": "کام ڈیلیور ہو گیا",
  "notification.job.delivered.message": 'کام "{title}" ڈیلیور ہو گیا۔',
  "notification.job.overdue.title": "کام کی آخری تاریخ گزر چکی",
  "notification.job.overdue.message":
    'کام "{title}" کی آخری تاریخ {dueDate} تھی۔',
  "notification.job.balance_due.title": "ادائیگی باقی ہے",
  "notification.job.balance_due.message": 'کام "{title}" پر {amount} باقی ہے۔',
  "notification.job.reopened.title": "کام دوبارہ کھولا گیا",
  "notification.job.reopened.message": 'کام "{resourceId}" دوبارہ کھولا گیا۔',
  "notification.payment.recorded.title": "ادائیگی درج ہوئی",
  "notification.payment.recorded.message": "{amount} کی ادائیگی درج ہوئی۔",
  "notification.payment.refunded.title": "واپسی درج ہوئی",
  "notification.payment.refunded.message": "{amount} کی واپسی درج ہوئی۔",
  "notification.customer.created.title": "گاہک شامل ہوا",
  "notification.customer.created.message": "گاہک کا ریکارڈ بنایا گیا۔",
  "notification.customer.updated.title": "گاہک کی تفصیلات بدلی گئیں",
  "notification.customer.updated.message": "گاہک کا ریکارڈ اپ ڈیٹ ہو گیا۔",
  "notification.member.added.title": "ٹیم کا رکن شامل ہوا",
  "notification.member.added.message": "ورکسپیس میں نیا رکن شامل ہو گیا۔",
  "notification.file.uploaded.title": "فائل کی اجازت",
  "notification.file.uploaded.message":
    "{resourceType} کے لیے فائل اپ لوڈ کی اجازت ملی۔",
  "notification.business.created.title": "ورکسپیس بنایا گیا",
  "notification.business.created.message": "یہ ورکسپیس بنایا گیا۔",
  "notification.activity.title": "ورکسپیس کی سرگرمی",
  "notification.activity.message": "واقعہ: {action}",
  "analytics.title": "تجزیہ",
  "analytics.description": "آپ کی موجودہ رپورٹس سے حاصل کردہ رجحانات۔",
  "analytics.totalJobs": "کل کام",
  "analytics.customers": "گاہک",
  "analytics.revenue": "آمدنی",
  "analytics.refunds": "واپسیاں",
  "analytics.outstanding": "باقی رقم",
  "analytics.statusBreakdown": "کام کی حالت کا خلاصہ",
  "analytics.trends": "کام کے بہاؤ کے رجحانات",
  "analytics.deliveryRate": "ڈیلیوری کی شرح",
  "analytics.paymentMix": "ادائیگیوں کی تقسیم",
  "analytics.noData": "ابھی رپورٹ کا ڈیٹا نہیں ہے۔",
  "analytics.loading": "تجزیہ لوڈ ہو رہا ہے...",
  "analytics.error": "یہ رپورٹ لوڈ نہیں ہو سکی۔",
  "analytics.ofTotal": "{total} کام میں سے {count}",
  "status.inquiry": "دریافت",
  "status.confirmed": "تصدیق شدہ",
  "status.in_progress": "جاری",
  "status.ready": "تیار",
  "status.delivered": "ڈیلیور شدہ",
  "status.unknown": "نامعلوم",
  "language.title": "زبان کی ترتیبات",
  "language.description": "انٹرفیس کے لیبلز کے لیے زبان منتخب کریں۔",
  "language.label": "انٹرفیس کی زبان",
  "language.current": "موجودہ زبان",
  "language.note": "کاروباری ڈیٹا اور گاہک کے مواد کا ترجمہ نہیں کیا جاتا۔",
  "share.whatsApp": "واٹس ایپ پر شیئر کریں",
};

export const dictionaries: Record<Language, Record<TranslationKey, string>> = {
  en,
  ur,
};

export function hasTranslationKey(value: string): value is TranslationKey {
  return Object.prototype.hasOwnProperty.call(dictionaries.en, value);
}

export function translate(
  language: Language,
  key: TranslationKey,
  values?: TranslationValues,
): string {
  const template = dictionaries[language][key];

  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values?.[name];

    return value === undefined ? match : String(value);
  });
}
