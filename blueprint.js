// מבנה המערכת. הפורמט המלא: library/blueprint-format.md
window.BLUEPRINT = {
  id: 'zicherman-tazkorot',
  name: 'תזכורות · יהודה זיכרמן',
  purpose: 'כל מה שצריך לזכור, לפי נושא ותאריך. כל בוקר רואים מה יש היום, מסמנים "בוצע", ומה שלא הספקת מעבירים ליום אחר בלחיצה.',
  owner: 'יהודה',
  style: 'clean-pro',
  styleOptions: ['clean-pro', 'bold-dark', 'playful-blocks'],
  brand: { accent: '#E2E47A', logo: '' },
  styleAccents: { 'clean-pro': '#1A1A17', 'playful-blocks': '#1A1A17' },
  cover: '',

  // המסך הראשי: "היום" (custom.js), במקום הדשבורד הרגיל
  home: 'today',
  extraNav: [{ view: 'agenda', label: 'יומן', icon: 'calendar' }],

  roles: [
    { id: 'owner', label: 'יהודה', can: 'רואה, מוסיף ומעדכן הכל, מהטלפון ומהמחשב' }
  ],

  tables: [
    {
      id: 'reminders', label: 'משימות', item: 'משימה', gender: 'f', icon: 'list',
      title: 'what', subtitle: 'who', status: 'status', date: 'when',
      fields: [
        { id: 'what', label: 'מה צריך לעשות', type: 'text', required: true },
        { id: 'who', label: 'מול מי (שם)', type: 'text' },
        { id: 'phone', label: 'טלפון', type: 'phone' },
        { id: 'topic', label: 'נושא', type: 'select', options: ['רישוי והיתרים', 'טופס 4 ופיקוח', 'משפטי וטאבו', 'תשלומים', 'כללי'] },
        { id: 'when', label: 'תאריך', type: 'date' },
        { id: 'status', label: 'מצב', type: 'status', options: [
          { v: 'לביצוע', color: 'red' },
          { v: 'מחכה לתשובה', color: 'yellow' },
          { v: 'בוצע', color: 'green', done: true }
        ] },
        { id: 'amount', label: 'סכום (אם יש)', type: 'money' },
        { id: 'notes', label: 'פירוט', type: 'longtext' }
      ]
    }
  ],

  dashboard: {
    kpis: [
      { label: 'להיום', table: 'reminders', period: 'today', where: { status: ['לביצוע', 'מחכה לתשובה'] } },
      { label: 'לביצוע', table: 'reminders', count: { status: 'לביצוע' } },
      { label: 'מחכה לתשובה', table: 'reminders', count: { status: 'מחכה לתשובה' } }
    ],
    focus: { table: 'reminders', where: { status: 'לביצוע' }, label: 'פתוחות' },
    upcoming: { table: 'reminders', field: 'when', days: 7 }
  },

  automations: [
    { label: 'מסך "היום": מה יש היום, ומה נשאר מאתמול באיחור', status: 'פעיל' },
    { label: 'כפתור "בוצע", והעברה למחר, לעוד שבוע או לכל תאריך, בלחיצה אחת', status: 'פעיל' },
    { label: 'סימון כמה פעמים משימה כבר נדחתה', status: 'פעיל' },
    { label: 'חיוג ווואטסאפ ישר מהמשימה', status: 'פעיל' },
    { label: 'מייל כל בוקר עם המשימות של אותו יום', status: 'בהמשך' }
  ],

  publicForms: [],

  // המשימות עצמן שמורות בענן בלבד
  samples: { reminders: [] }
};
