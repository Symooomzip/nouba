export const languages = ["en", "fr", "ar"];
export const lang = languages.includes(localStorage.lang)
  ? localStorage.lang
  : "en";
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
const words: Record<string, string> = {
  period:
    "Last 90 days · Casablanca time|90 derniers jours · heure de Casablanca|آخر 90 يوماً بتوقيت الدار البيضاء",
  served: "Customers served|Clients servis|تمت خدمتهم",
  median: "Median wait|Attente médiane|وسيط وقت الانتظار",
  left: "Cancelled or absent|Annulations et absences|الإلغاءات والغياب",
  hours: "Busiest arrival hours|Heures de forte affluence|ساعات الذروة",
  accuracy:
    "Waits inside the first estimate|Attentes dans la première fourchette|انتظار ضمن التقدير الأول",
  nodata: "Not enough data|Données insuffisantes|البيانات غير كافية",
  sample:
    "Peak hours and accuracy need at least five arrivals or measured waits respectively. Pauses do not count.|Les heures de pointe demandent cinq arrivées et la précision cinq attentes mesurées. Les pauses sont exclues.|تتطلب ساعات الذروة خمسة وافدين على الأقل، والدقة خمس حالات انتظار مقاسة. لا تُحسب فترات التوقف.",
  lead: "Take a number.|Prenez un ticket.|خذ رقمك.",
  tag: "Take your time.|Prenez le temps.|وخذ راحتك.",
  intro:
    "A live queue for your shop. Customers scan a QR code, step out and come back when it’s their turn.|Une file en direct pour votre établissement. Scannez le QR code, sortez et revenez à votre tour.|طابور مباشر لمحلك. يمسح الزبون الرمز ويغادر ثم يعود عندما يحين دوره.",
  create: "Create my queue|Créer ma file|أنشئ طابوري",
  scan: "Scan the QR code|Scannez le QR code|امسح الرمز",
  track: "Follow your number|Suivez votre numéro|تابع رقمك",
  return: "Come back when called|Revenez à votre tour|عد عند النداء",
  name: "Shop name|Nom de l’établissement|اسم المحل",
  type: "Business type|Activité|نوع النشاط",
  barber: "Barber|Coiffeur|حلاق",
  clinic: "Clinic|Cabinet médical|عيادة",
  office: "Office|Bureau|مكتب",
  other: "Other|Autre|آخر",
  minutes:
    "Usual minutes per customer|Minutes par client|الدقائق المعتادة لكل زبون",
  desks: "Number of desks|Nombre de guichets|عدد الشبابيك",
  ready: "Save these details|Conservez ces codes|احتفظ بهذه الرموز",
  once: "The recovery code appears only once. Keep both codes private.|Le code de secours ne sera affiché qu’une fois. Gardez ces codes secrets.|يظهر رمز الاسترجاع مرة واحدة فقط. احتفظ بالرمزين بسرية.",
  pin: "Desk PIN|Code PIN du guichet|الرمز السري للشباك",
  backup: "Recovery code|Code de secours|رمز الاسترجاع",
  print: "Print A4 poster|Imprimer l’affiche A4|اطبع الملصق بحجم A4",
  poster: "Scan to join|Scannez pour prendre un ticket|امسح الرمز لأخذ رقم",
  ask: "Enter the six digits shown at the desk or on the room screen.|Saisissez les six chiffres affichés au guichet ou en salle.|أدخل الأرقام الستة الظاهرة على الشاشة أو عند الشباك.",
  desk: "Desk|Guichet|شباك",
  room: "Room screen|Écran de salle|شاشة القاعة",
  owner: "Queue statistics|Statistiques|الإحصائيات",
  login: "Sign in|Se connecter|دخول",
  credential:
    "PIN or recovery code|PIN ou code de secours|الرمز السري أو رمز الاسترجاع",
  code: "Room code|Code de la salle|رمز القاعة",
  join: "Take a ticket|Prendre un ticket|خذ رقماً",
  ticket: "My ticket|Mon ticket|تذكرتي",
  next: "Next|Suivant|التالي",
  absent: "Not here|Absent|غائب",
  add: "Add a person|Ajouter une personne|أضف شخصاً",
  open: "Open the day|Ouvrir la journée|ابدأ اليوم",
  close: "Close the day|Clôturer la journée|أنه اليوم",
  confirm:
    "End all tickets? This cannot be undone.|Terminer tous les tickets ? Cette action est définitive.|إنهاء كل التذاكر؟ لا يمكن التراجع.",
  undo: "Undo|Annuler l’action|تراجع",
  pause: "Pause|Suspendre|توقّف مؤقتاً",
  resume: "Resume|Reprendre|استأنف",
  pair: "Create private room link|Créer un lien privé pour la salle|أنشئ رابطاً خاصاً للشاشة",
  unpair: "Revoke room link|Révoquer le lien|ألغ رابط الشاشة",
  logout:
    "Sign out all desks|Déconnecter tous les guichets|سجّل خروج كل الشبابيك",
  pass: "Let the next person pass|Laisser passer une personne|دع الشخص التالي يمر",
  cancel: "Cancel ticket|Annuler le ticket|ألغ التذكرة",
  rejoin: "Rejoin the queue|Reprendre ma place|عد للطابور",
  waiting: "Waiting|En attente|في الانتظار",
  called: "It’s your turn!|À votre tour !|حان دورك!",
  soon: "Almost your turn|Bientôt votre tour|اقترب دورك",
  done: "Service complete|Service terminé|انتهت الخدمة",
  no_show: "You missed your turn|Vous avez manqué votre tour|فاتك دورك",
  cancelled: "Ticket cancelled|Ticket annulé|أُلغيت التذكرة",
  closed: "Queue closed|File fermée|الطابور مغلق",
  ahead: "People ahead|Personnes avant vous|أشخاص قبلك",
  wait: "Estimated wait|Attente estimée|الانتظار المتوقع",
  min: "min|min|د",
  learning: "Still learning|Estimation en cours d’ajustement|ما زلنا نتعلم",
  paused: "Queue paused|File en pause|الطابور متوقف مؤقتاً",
  keep: "Keep this page open and your screen unlocked for alerts.|Gardez cette page ouverte et l’écran déverrouillé pour les alertes.|اترك الصفحة مفتوحة والشاشة غير مقفلة لتلقي التنبيهات.",
  sound: "Enable sound|Activer le son|شغّل الصوت",
  enabled: "Sound on|Son activé|الصوت مفعّل",
  now: "Now calling|En cours|النداء الآن",
  up: "Up next|À suivre|التالي في الطابور",
  empty: "No one waiting|Personne en attente|لا أحد ينتظر",
  live: "Live|En direct|مباشر",
  offline:
    "Offline. Last known state. Controls disabled.|Hors ligne. Dernier état connu. Commandes désactivées.|انقطع الاتصال. هذه آخر حالة معروفة. الأزرار معطلة.",
  loading: "Connecting…|Connexion…|جارٍ الاتصال…",
  invalid:
    "Check your details and try again.|Vérifiez les informations et réessayez.|تحقق من المعلومات وحاول مجدداً.",
  stale:
    "The queue changed. Check the latest numbers.|La file a changé. Vérifiez les numéros.|تغيّر الطابور. تحقق من الأرقام.",
  wrong:
    "Incorrect PIN or recovery code.|PIN ou code de secours incorrect.|الرمز غير صحيح.",
  expired:
    "Code or return period expired. Check at the desk.|Code ou délai expiré. Adressez-vous au guichet.|الرمز أو المهلة منتهية. راجع الشباك.",
  limited:
    "Too many attempts. Try later.|Trop de tentatives. Réessayez plus tard.|محاولات كثيرة. حاول لاحقاً.",
  denied:
    "Access denied. Ask the desk.|Accès refusé. Consultez le guichet.|تعذّر الدخول. راجع الشباك.",
  remove: "Remove|Retirer|أزل",
  crowded:
    "Too many tickets from this connection. Ask at the desk.|Trop de tickets depuis cette connexion. Adressez-vous au guichet.|تذاكر كثيرة من هذا الاتصال. راجع الشباك.",
  connect: "Connect a TV|Connecter une télé|اربط شاشة تلفاز",
  tvask:
    "On the TV, open {}\nThen type the 6-digit code it shows:|Sur la télé, ouvrez {}\nPuis saisissez le code à 6 chiffres affiché :|افتح {} على التلفاز\nثم اكتب الرمز المكوّن من 6 أرقام:",
  tvdone: "TV connected.|Télé connectée.|تم ربط التلفاز.",
  tvcode:
    "No TV is showing this code. Check the number.|Aucune télé n’affiche ce code. Vérifiez le numéro.|لا يوجد تلفاز يعرض هذا الرمز. تحقق من الرقم.",
  tvhead: "Connect this screen|Connecter cet écran|اربط هذه الشاشة",
  tvhow:
    "At the desk, choose “Connect a TV” and type this code.|Au guichet, choisissez « Connecter une télé » et saisissez ce code.|من صفحة الشباك، اختر «اربط شاشة تلفاز» واكتب هذا الرمز.",
  active:
    "You already have a ticket.|Vous avez déjà un ticket.|لديك تذكرة بالفعل.",
  full: "Daily limit reached.|Limite quotidienne atteinte.|بلغ الطابور الحد اليومي.",
  again: "Take another ticket|Prendre un autre ticket|خذ رقماً جديداً",
  manage: "Manage queue|Gérer la file|إدارة الطابور",
  walk: "Walk-in ticket|Ticket sur place|تذكرة حضورية",
  dismiss: "Done|Terminé|تم",
};
export const t = (key: string) =>
  (words[key] || words.invalid).split("|")[languages.indexOf(lang)];
