// ar-MA is Darija. A phone set to Arabic starts in Darija.
export const languages = ["en", "fr", "ar", "ar-MA"];
const phone = navigator.language.slice(0, 2);
export const lang: string = languages.includes(localStorage.lang)
  ? localStorage.lang
  : phone === "ar"
    ? "ar-MA"
    : phone === "fr"
      ? "fr"
      : "en";
document.documentElement.lang = lang;
document.documentElement.dir = lang.startsWith("ar") ? "rtl" : "ltr";
const words: Record<string, string> = {
  period:
    "Last 90 days · Casablanca time|90 derniers jours · heure de Casablanca|آخر 90 يوماً بتوقيت الدار البيضاء|آخر 90 يوم · بتوقيت المغرب",
  served: "Customers served|Clients servis|تمت خدمتهم|شحال من كليان تخدم",
  median:
    "Median wait|Attente médiane|وسيط وقت الانتظار|شحال كيتسناو الناس (الوسط)",
  left: "Cancelled or absent|Annulations et absences|الإلغاءات والغياب|لي لغاو ولا ما جاوش",
  hours:
    "Busiest arrival hours|Heures de forte affluence|ساعات الذروة|السوايع لي فيهم الزحام",
  accuracy:
    "Waits inside the first estimate|Attentes dans la première fourchette|انتظار ضمن التقدير الأول|شحال من مرة صدق التقدير ديالنا",
  nodata:
    "Not enough data|Données insuffisantes|البيانات غير كافية|مازال ما كاينش معلومات كافية",
  sample:
    "Peak hours and accuracy need at least five arrivals or measured waits respectively. Pauses do not count.|Les heures de pointe demandent cinq arrivées et la précision cinq attentes mesurées. Les pauses sont exclues.|تتطلب ساعات الذروة خمسة وافدين على الأقل، والدقة خمس حالات انتظار مقاسة. لا تُحسب فترات التوقف.|باش يبانو السوايع والدقة خاص على الأقل خمسة د الكليان. وقت التوقيف ما محسوبش.",
  lead: "Take a number.|Prenez un ticket.|خذ رقمك.|خود نمرتك.",
  tag: "Take your time.|Prenez le temps.|وخذ راحتك.|وسير قضي غرضك.",
  intro:
    "A live queue for your shop. Customers scan a QR code, step out and come back when it’s their turn.|Une file en direct pour votre établissement. Scannez le QR code, sortez et revenez à votre tour.|طابور مباشر لمحلك. يمسح الزبون الرمز ويغادر ثم يعود عندما يحين دوره.|الصف ديال المحل ديالك فالتيليفون. الكليان كيسكاني الكود، كيمشي يقضي غرضو، وكيرجع ملي توصل نوبتو.",
  create: "Create my queue|Créer ma file|أنشئ طابوري|صاوب الصف ديالي",
  scan: "Scan the QR code|Scannez le QR code|امسح الرمز|سكاني الكود QR",
  track: "Follow your number|Suivez votre numéro|تابع رقمك|تبع نمرتك",
  return:
    "Come back when called|Revenez à votre tour|عد عند النداء|رجع ملي نعيطو ليك",
  name: "Shop name|Nom de l’établissement|اسم المحل|سمية المحل",
  type: "Business type|Activité|نوع النشاط|شنو كدير؟",
  barber: "Barber|Coiffeur|حلاق|حلاق",
  clinic: "Clinic|Cabinet médical|عيادة|طبيب",
  office: "Office|Bureau|مكتب|بيرو",
  other: "Other|Autre|آخر|حاجة أخرى",
  minutes:
    "Usual minutes per customer|Minutes par client|الدقائق المعتادة لكل زبون|شحال من دقيقة كياخد كل كليان؟",
  desks:
    "Number of desks|Nombre de guichets|عدد الشبابيك|شحال من واحد كيخدم فالمحل؟",
  ready:
    "Save these details|Conservez ces codes|احتفظ بهذه الرموز|خبي هاد الكودات عندك",
  once: "The recovery code appears only once. Keep both codes private.|Le code de secours ne sera affiché qu’une fois. Gardez ces codes secrets.|يظهر رمز الاسترجاع مرة واحدة فقط. احتفظ بالرمزين بسرية.|كود الطوارئ كيبان غير مرة وحدة. كتبهم وما توريهم لحد.",
  pin: "Desk PIN|Code PIN du guichet|الرمز السري للشباك|الكود السري ديالك",
  backup:
    "Recovery code|Code de secours|رمز الاسترجاع|كود الطوارئ (إلا نسيتي السري)",
  print:
    "Print A4 poster|Imprimer l’affiche A4|اطبع الملصق بحجم A4|طبع الورقة ديال الحيط",
  poster:
    "Scan to join|Scannez pour prendre un ticket|امسح الرمز لأخذ رقم|سكاني باش تاخد نمرة",
  ask: "Enter the six digits shown at the desk or on the room screen.|Saisissez les six chiffres affichés au guichet ou en salle.|أدخل الأرقام الستة الظاهرة على الشاشة أو عند الشباك.|كتب 6 الأرقام لي باينين فالشاشة ولا عند مول المحل.",
  desk: "Desk|Guichet|شباك|البلاصة",
  room: "Room screen|Écran de salle|شاشة القاعة|شاشة القاعة",
  owner: "Queue statistics|Statistiques|الإحصائيات|الإحصائيات",
  login: "Sign in|Se connecter|دخول|دخل",
  credential:
    "PIN or recovery code|PIN ou code de secours|الرمز السري أو رمز الاسترجاع|الكود السري ولا كود الطوارئ",
  code: "Room code|Code de la salle|رمز القاعة|كود اليوم",
  join: "Take a ticket|Prendre un ticket|خذ رقماً|خود نمرة",
  ticket: "My ticket|Mon ticket|تذكرتي|النمرة ديالي",
  next: "Next|Suivant|التالي|لي موراه",
  absent: "Not here|Absent|غائب|ما كاينش",
  add: "Add a person|Ajouter une personne|أضف شخصاً|زيد واحد",
  open: "Open the day|Ouvrir la journée|ابدأ اليوم|بدا النهار",
  close: "Close the day|Clôturer la journée|أنه اليوم|سد النهار",
  confirm:
    "End all tickets? This cannot be undone.|Terminer tous les tickets ? Cette action est définitive.|إنهاء كل التذاكر؟ لا يمكن التراجع.|بغيتي تسد النهار وتسالي كاع النمر؟ ما كاينش الرجوع.",
  undo: "Undo|Annuler l’action|تراجع|رجع ليا هادي",
  pause: "Pause|Suspendre|توقّف مؤقتاً|وقف شوية",
  resume: "Resume|Reprendre|استأنف|كمل",
  pair: "Create private room link|Créer un lien privé pour la salle|أنشئ رابطاً خاصاً للشاشة|صاوب ليان ديال الشاشة",
  unpair: "Revoke room link|Révoquer le lien|ألغ رابط الشاشة|قطع الشاشة",
  logout:
    "Sign out all desks|Déconnecter tous les guichets|سجّل خروج كل الشبابيك|خرج من كاع التيليفونات",
  pass: "Let the next person pass|Laisser passer une personne|دع الشخص التالي يمر|خلي لي مورايا يدوز",
  cancel: "Cancel ticket|Annuler le ticket|ألغ التذكرة|ما بقيتش باغي، لغيها",
  rejoin: "Rejoin the queue|Reprendre ma place|عد للطابور|رجعني للصف",
  waiting: "Waiting|En attente|في الانتظار|كيتسناو",
  called: "It’s your turn!|À votre tour !|حان دورك!|نوبتك وصلات!",
  soon: "Almost your turn|Bientôt votre tour|اقترب دورك|قربات نوبتك",
  done: "Service complete|Service terminé|انتهت الخدمة|صافي، ساليتي",
  no_show:
    "You missed your turn|Vous avez manqué votre tour|فاتك دورك|فاتتك النوبة",
  cancelled: "Ticket cancelled|Ticket annulé|أُلغيت التذكرة|النمرة تلغات",
  closed: "Queue closed|File fermée|الطابور مغلق|الصف مسدود",
  ahead: "People ahead|Personnes avant vous|أشخاص قبلك|شحال قدامك",
  wait: "Estimated wait|Attente estimée|الانتظار المتوقع|غادي تتسنى تقريبا",
  min: "min|min|د|دقيقة",
  learning:
    "Still learning|Estimation en cours d’ajustement|ما زلنا نتعلم|مازال كنتعلمو، التقدير ماشي مضبوط",
  paused: "Queue paused|File en pause|الطابور متوقف مؤقتاً|الصف واقف شوية",
  keep: "Keep this page open and your screen unlocked for alerts.|Gardez cette page ouverte et l’écran déverrouillé pour les alertes.|اترك الصفحة مفتوحة والشاشة غير مقفلة لتلقي التنبيهات.|خلي هاد الصفحة محلولة والتيليفون شاعل باش يوصلك التنبيه.",
  sound: "Enable sound|Activer le son|شغّل الصوت|شعل الصوت",
  enabled: "Sound on|Son activé|الصوت مفعّل|الصوت شاعل",
  now: "Now calling|En cours|النداء الآن|دابا النوبة ديال",
  up: "Up next|À suivre|التالي في الطابور|لي جايين",
  empty: "No one waiting|Personne en attente|لا أحد ينتظر|ما كاين حد كيتسنى",
  live: "Live|En direct|مباشر|خدام",
  offline:
    "Offline. Last known state. Controls disabled.|Hors ligne. Dernier état connu. Commandes désactivées.|انقطع الاتصال. هذه آخر حالة معروفة. الأزرار معطلة.|الكونيكسيون تقطعات. هادشي آخر حاجة وصلاتنا. البوطونات حابسين حتى ترجع.",
  loading: "Connecting…|Connexion…|جارٍ الاتصال…|كنتكونيكطاو…",
  invalid:
    "Check your details and try again.|Vérifiez les informations et réessayez.|تحقق من المعلومات وحاول مجدداً.|كاين شي غلط. شوف شنو كتبتي وعاود.",
  stale:
    "The queue changed. Check the latest numbers.|La file a changé. Vérifiez les numéros.|تغيّر الطابور. تحقق من الأرقام.|الصف تبدل. شوف النمر الجداد.",
  wrong:
    "Incorrect PIN or recovery code.|PIN ou code de secours incorrect.|الرمز غير صحيح.|الكود غالط.",
  expired:
    "Code or return period expired. Check at the desk.|Code ou délai expiré. Adressez-vous au guichet.|الرمز أو المهلة منتهية. راجع الشباك.|الكود سالا ولا الوقت فات. سول مول المحل.",
  limited:
    "Too many attempts. Try later.|Trop de tentatives. Réessayez plus tard.|محاولات كثيرة. حاول لاحقاً.|عاودتي بزاف د المرات. تسنى شوية وعاود.",
  denied:
    "Access denied. Ask the desk.|Accès refusé. Consultez le guichet.|تعذّر الدخول. راجع الشباك.|ما عندكش الحق تدخل هنا. سول مول المحل.",
  remove: "Remove|Retirer|أزل|حيد",
  crowded:
    "Too many tickets from this connection. Ask at the desk.|Trop de tickets depuis cette connexion. Adressez-vous au guichet.|تذاكر كثيرة من هذا الاتصال. راجع الشباك.|تخداو بزاف د النمر من هاد الكونيكسيون. سول مول المحل.",
  connect: "Connect a TV|Connecter une télé|اربط شاشة تلفاز|ركب التلفازة",
  tvask:
    "On the TV, open {}\nThen type the 6-digit code it shows:|Sur la télé, ouvrez {}\nPuis saisissez le code à 6 chiffres affiché :|افتح {} على التلفاز\nثم اكتب الرمز المكوّن من 6 أرقام:|فالتلفازة حل {}\nومن بعد كتب هنا 6 الأرقام لي غادي يبانو فيها:",
  tvdone: "TV connected.|Télé connectée.|تم ربط التلفاز.|التلفازة تركبات.",
  tvcode:
    "No TV is showing this code. Check the number.|Aucune télé n’affiche ce code. Vérifiez le numéro.|لا يوجد تلفاز يعرض هذا الرمز. تحقق من الرقم.|ما كاينة حتى تلفازة فيها هاد الكود. شوف الأرقام مزيان.",
  tvhead:
    "Connect this screen|Connecter cet écran|اربط هذه الشاشة|ركب هاد الشاشة",
  tvhow:
    "At the desk, choose “Connect a TV” and type this code.|Au guichet, choisissez « Connecter une télé » et saisissez ce code.|من صفحة الشباك، اختر «اربط شاشة تلفاز» واكتب هذا الرمز.|فالتيليفون ديال المحل، ورك على «ركب التلفازة» وكتب هاد الكود.",
  active:
    "You already have a ticket.|Vous avez déjà un ticket.|لديك تذكرة بالفعل.|راه عندك نمرة ديجا.",
  full: "Daily limit reached.|Limite quotidienne atteinte.|بلغ الطابور الحد اليومي.|النمر ديال اليوم سالاو.",
  again:
    "Take another ticket|Prendre un autre ticket|خذ رقماً جديداً|خود نمرة جديدة",
  manage: "Manage queue|Gérer la file|إدارة الطابور|الصف ديالي",
  walk: "Walk-in ticket|Ticket sur place|تذكرة حضورية|النمرة ديال لي بلا تيليفون",
  dismiss: "Done|Terminé|تم|صافي",
  notify:
    "Notify me when it’s my turn|Prévenez-moi quand c’est mon tour|نبّهني عندما يحين دوري|علمني ملي توصل نوبتي",
  notified:
    "Alerts are on. You can lock your phone. Stay online and not too far.|Alertes activées. Vous pouvez verrouiller le téléphone. Restez connecté et pas trop loin.|التنبيهات مفعّلة. يمكنك قفل هاتفك. ابقَ متصلاً بالإنترنت وقريباً.|صافي، غادي نعلموك. تقدر تسد التيليفون. غير خلي الكونيكسيون شاعلة وما تبعدش بزاف.",
  blocked:
    "Alerts are blocked for this site. Allow them in the phone settings, or keep this page open.|Les alertes sont bloquées pour ce site. Autorisez-les dans les réglages, ou gardez cette page ouverte.|التنبيهات محظورة لهذا الموقع. اسمح بها من الإعدادات أو اترك الصفحة مفتوحة.|التنبيهات مسدودين. حلهم من الإعدادات ديال التيليفون، ولا خلي هاد الصفحة محلولة.",
  noalert:
    "This browser cannot send alerts. Keep this page open.|Ce navigateur ne peut pas envoyer d’alertes. Gardez cette page ouverte.|هذا المتصفح لا يدعم التنبيهات. اترك الصفحة مفتوحة.|هاد النافيگاتور ما كيصيفطش التنبيهات. خلي هاد الصفحة محلولة.",
  testalert:
    "You will get a message like this when your turn is close.|Vous recevrez un message comme celui-ci quand votre tour approche.|ستصلك رسالة كهذه عند اقتراب دورك.|غادي يوصلك ميساج بحال هادا ملي تقرب نوبتك.",
  openit:
    "Tap to see your ticket.|Touchez pour voir votre ticket.|اضغط لرؤية تذكرتك.|ورك هنا باش تشوف نمرتك.",
  install:
    "Put Nouba on my phone|Mettre Nouba sur mon téléphone|أضف نوبة إلى هاتفي|حط نوبة فالتيليفون ديالي",
  ios: "On iPhone, alerts need Nouba on your home screen:|Sur iPhone, les alertes demandent Nouba sur l’écran d’accueil :|على الآيفون، تحتاج التنبيهات إلى إضافة نوبة للشاشة الرئيسية:|فالآيفون، خاص تحط نوبة فالشاشة اللولة باش يوصلوك التنبيهات:",
  ios1: "Tap the Share button in Safari|Touchez le bouton Partager dans Safari|اضغط زر المشاركة في سفاري|ورك على البوطونة ديال Partager ف Safari",
  ios2: "Choose “Add to Home Screen”|Choisissez « Sur l’écran d’accueil »|اختر «إضافة إلى الشاشة الرئيسية»|ختار «Sur l’écran d’accueil»",
  ios3: "Open Nouba from its new icon, then turn alerts on|Ouvrez Nouba depuis sa nouvelle icône, puis activez les alertes|افتح نوبة من أيقونتها الجديدة ثم فعّل التنبيهات|حل نوبة من الأيقونة الجديدة، ومن بعد شعل التنبيهات",
  how: "How it works|Comment ça marche|كيف يعمل|كيفاش خدام",
  skip: "Skip|Passer|تخطَّ|دوز هادشي",
  back: "Back|Retour|السابق|رجع",
  onward: "Continue|Continuer|متابعة|زيد",
  start: "Let’s start|C’est parti|لنبدأ|يالله نبداو",
  why: "Why it helps|À quoi ça sert|ما فائدته|علاش كتصلاح",
  tour_open:
    "Starts your day. The first customer gets A1.~Nobody can take a number while you are closed.|Démarre la journée. Le premier client reçoit A1.~Personne ne peut prendre de ticket quand vous êtes fermé.|يبدأ يومك. أول زبون يأخذ A1.~لا أحد يأخذ رقماً والمحل مغلق.|ورك عليها الصباح ملي تحل. أول كليان غادي ياخد A1.~باش حتى واحد ما ياخد نمرة والمحل مسدود.",
  tour_print:
    "Prints a page with your QR code. Put it on the wall or the door.~Customers scan it and take their own number, so you never stop working.|Imprime une page avec votre QR code. Collez-la au mur ou sur la porte.~Les clients prennent leur ticket seuls, sans vous interrompre.|يطبع ورقة فيها رمز QR. علّقها على الجدار أو الباب.~يأخذ الزبائن أرقامهم وحدهم دون أن تتوقف عن العمل.|كتطبع ليك ورقة فيها الكود QR. علقها فالحيط ولا فالباب.~الكليان كيسكاني وكياخد النمرة بوحدو، وانت ما كتوقفش خدمتك.",
  tour_next:
    "Finishes the customer in the chair and calls the next one.~This is the button you will use all day. Their phone tells them to come.|Termine le client en cours et appelle le suivant.~C’est le bouton de toute la journée. Le téléphone du client le prévient.|ينهي الزبون الحالي وينادي التالي.~هذا الزر ستستعمله طوال اليوم. هاتف الزبون يخبره.|كتسالي مع الكليان لي عندك وكتعيط للي موراه.~هادي هي البوطونة لي غادي تخدم بيها النهار كامل. التيليفون ديال الكليان كيعلمو باش يجي.",
  tour_absent:
    "The person you called did not come. It calls the next one.~You lose no time. The late customer can come back once, within 30 minutes.|La personne appelée n’est pas venue. Appelle la suivante.~Vous ne perdez pas de temps. Le retardataire peut revenir une fois, sous 30 minutes.|الشخص المنادى لم يأتِ، فينادي التالي.~لا يضيع وقتك. يمكن للمتأخر أن يعود مرة واحدة خلال 30 دقيقة.|عيطتي لشي واحد وما جاش؟ ورك عليها وكتدوز للي موراه.~ما كيضيعش ليك الوقت. ولي تعطل يقدر يرجع مرة وحدة ف 30 دقيقة.",
  tour_add:
    "Gives a number to someone without a smartphone. Write it on paper for them.~Everyone waits in the same queue, fairly.|Donne un numéro à une personne sans smartphone. Notez-le sur papier.~Tout le monde est dans la même file, sans injustice.|يعطي رقماً لمن لا يملك هاتفاً ذكياً. اكتبه له على ورقة.~الجميع في طابور واحد وبعدل.|كتعطي نمرة للي ما عندوش تيليفون سمارت. كتبها ليه فورقة.~كلشي فصف واحد، وما كاينش لي يتحكر.",
  tour_remove:
    "Tap a waiting number to take it out of the queue.~Useful when someone leaves or a number was taken by mistake.|Touchez un numéro en attente pour le retirer de la file.~Utile si quelqu’un part ou si un ticket est pris par erreur.|اضغط على رقم ينتظر لإزالته من الطابور.~مفيد إذا غادر شخص أو أُخذ رقم بالخطأ.|ورك على شي نمرة كتسنى باش تحيدها من الصف.~كتصلاح إلا شي واحد مشا ولا تخدات شي نمرة بالغلط.",
  tour_pause:
    "Stops the queue for a moment. Tap again to continue.~For lunch, prayer or a break. Customers see that you paused.|Arrête la file un moment. Touchez encore pour reprendre.~Pour manger, prier ou souffler. Les clients voient la pause.|يوقف الطابور مؤقتاً. اضغط مجدداً للمتابعة.~للغداء أو الصلاة أو الراحة. يرى الزبائن أنك توقفت.|كتوقف الصف شوية. عاود ورك باش تكمل.~للغدا ولا الصلاة ولا ترتاح. الكليان كيبان ليهم بلي راك واقف.",
  tour_undo:
    "Takes back your last tap, within 2 minutes.~Nobody loses their turn because of a mistake.|Annule votre dernière action, pendant 2 minutes.~Personne ne perd son tour à cause d’une erreur.|يتراجع عن آخر ضغطة خلال دقيقتين.~لا أحد يخسر دوره بسبب خطأ.|غلطتي؟ كترجع ليك آخر حاجة ورّكتي عليها، قبل ما يدوزو 2 دقايق.~باش حتى واحد ما تمشي ليه النوبة على قبل شي غلطة.",
  tour_connect:
    "Shows the numbers on a TV in your shop. You can do it later.~Everyone sees whose turn it is, even without a phone.|Affiche les numéros sur une télé. Vous pourrez le faire plus tard.~Tout le monde voit à qui le tour, même sans téléphone.|يعرض الأرقام على تلفاز في المحل. يمكنك فعله لاحقاً.~الجميع يرى دور من، حتى دون هاتف.|كتبين النمر فالتلفازة ديال المحل. ماشي ضروري، تقدر ديرها من بعد.~كلشي كيشوف شكون لي وصلات نوبتو، واخا بلا تيليفون.",
  tour_owner:
    "Shows how many people came, how long they waited and your busy hours.~Helps you choose when to rest and when you need help.|Montre combien de clients sont venus, leur attente et vos heures chargées.~Aide à choisir quand se reposer et quand prendre de l’aide.|يبيّن عدد الزبائن ومدة انتظارهم وساعات الذروة.~يساعدك على معرفة متى ترتاح ومتى تحتاج مساعدة.|كتبين ليك شحال د الناس جاو، شحال تسناو، وفوقاش كيكون الزحام.~كتعرف فوقاش ترتاح وفوقاش خاصك شي واحد يعاونك.",
  tour_close:
    "Ends the day and all the numbers. You cannot undo it.~Waiting customers are told, and tomorrow starts at A1 again.|Termine la journée et tous les tickets. C’est définitif.~Les clients sont prévenus et demain repart à A1.|ينهي اليوم وكل الأرقام. لا يمكن التراجع.~يُخبَر المنتظرون، وغداً يبدأ العدّ من A1.|ورك عليها العشية ملي تسالي. كتسد كاع النمر وما كاينش الرجوع.~لي كيتسناو كيوصلهم الخبار، وغدا كتعاود تبدا من A1.",
};
export const t = (key: string) =>
  (words[key] || words.invalid).split("|")[languages.indexOf(lang)];
