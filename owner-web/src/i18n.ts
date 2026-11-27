// The owner page's words, in every language the team onboards owners in. English is the source.
// To add a language (Korean next): add its code to LOCALES and LANGUAGE_NAMES, add a messages
// object with every key, and allow the code in merchants.language with a new migration.

export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

/** Each language's name in itself, for the switch. */
export const LANGUAGE_NAMES: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
};

const en = {
  pageTitle: 'Your shop on You See LA',
  languageLabel: 'Language',
  loading: 'Loading your shop…',
  invalidTitle: "This link doesn't work",
  invalidBody:
    'It may be old or copied wrong. Ask the You See LA team for a new card.',
  networkBody:
    "We couldn't reach You See LA. Check your connection and try again.",
  notConfigured: "This page isn't set up yet. Tell the You See LA team.",
  retry: 'Try again',
  hidden:
    "Your shop is hidden in the app right now. Ask the team if you're not sure why.",
  missingTitle: 'Still missing from your listing',
  missingHours: 'Your usual hours, so visitors know when to come.',
  missingPick:
    "An owner's pick: one thing you'd tell a first-time visitor to try.",
  missingPhoto: 'A photo of your shop.',
  todayTitle: 'Today, {{date}}',
  todayUsual: 'Open, usual hours',
  todayClosed: 'Closed today',
  todayDifferent: 'Different hours today',
  todaySave: 'Save today’s hours',
  todayNowUsual: 'Visitors see your usual hours today: {{hours}}.',
  todayNowClosed: 'Visitors see you as closed today.',
  todayNowHours: 'Visitors see these hours today: {{hours}}.',
  todayNeedsHours: 'Add your usual hours first. Then you can change today.',
  closedAllDay: 'closed',
  hoursTitle: 'Usual hours',
  hoursHint: 'Changes show in the app as soon as you save.',
  closed: 'Closed',
  opens: 'Opens',
  closes: 'Closes',
  overnight: 'Closes after midnight',
  addHours: 'Add more hours',
  removeHours: 'Remove these hours',
  saveHours: 'Save hours',
  hoursSaved: 'Saved. Visitors see the new hours now.',
  todaySaved: 'Saved. Visitors see this for today.',
  errMissingTime: 'Add both times, or mark the day closed.',
  errCloseBeforeOpen:
    'Closing has to be after opening. If you close after midnight, tick the box.',
  errOvernightTooLong:
    'After midnight, closing has to be earlier than opening.',
  errOverlap: 'These hours overlap the ones above.',
  errTooMany: 'Three sets of hours a day at most.',
  errFixHours: 'Fix the hours marked below, then save again.',
  pickTitle: "Owner's pick",
  pickHint:
    "One thing you'd tell a first-time visitor to try. Up to 280 characters.",
  pickNow: 'In the app now: “{{text}}”',
  pickSend: 'Send for review',
  pickEmpty: 'Write your pick first.',
  photoTitle: 'Photo',
  photoHint:
    'A photo you took of your shop. We make it smaller before it’s sent.',
  photoNow:
    'Your shop has a photo in the app. A new one replaces it once approved.',
  photoChoose: 'Choose a photo',
  photoSending: 'Sending your photo…',
  photoNotImage: "That file isn't a photo we can use. Choose a JPEG or PNG.",
  sentForReview: 'Sent. It shows in the app once the team checks it.',
  pendingPick: 'Your pick is waiting for the team to check it.',
  pendingPhoto: 'Your photo is waiting for the team to check it.',
  weekTitle: 'This week',
  weekCheckins_one: '{{count}} visitor checked in.',
  weekCheckins_other: '{{count}} visitors checked in.',
  weekAdded_one: '{{count}} visitor added you to their day.',
  weekAdded_other: '{{count}} visitors added you to their day.',
  weekCorridor: 'Across {{shops}} shops on the corridor: {{count}} check-ins.',
  tooManyChanges:
    "That's a lot of changes in an hour. Wait a while, then try again.",
  saveFailed: "That didn't save. Try again.",
  privateNote: "This page is only for you. Don't share the link.",
  sourceNote: 'Your listing started from OpenStreetMap and LA City records.',
  osmCredit: '© OpenStreetMap contributors',
  dayNames: 'Sunday,Monday,Tuesday,Wednesday,Thursday,Friday,Saturday',
  cardTitle: 'Update {{shop}} on You See LA',
  cardSteps:
    "Scan this with your phone's camera. You can change your hours, close for the day, and send your pick and a photo.",
  cardPrivate:
    'Keep this card private: anyone with it can change your listing. If you lose it, tell the team and we’ll cancel it.',
};

export type MessageKey = keyof typeof en;
type Messages = Record<MessageKey, string>;

const es: Messages = {
  pageTitle: 'Tu comercio en You See LA',
  languageLabel: 'Idioma',
  loading: 'Cargando tu comercio…',
  invalidTitle: 'Este enlace no funciona',
  invalidBody:
    'Puede ser antiguo o estar mal copiado. Pide una tarjeta nueva al equipo de You See LA.',
  networkBody:
    'No pudimos conectar con You See LA. Revisa tu conexión e inténtalo de nuevo.',
  notConfigured:
    'Esta página todavía no está lista. Avísale al equipo de You See LA.',
  retry: 'Intentar de nuevo',
  hidden:
    'Tu comercio está oculto en la app ahora. Pregúntale al equipo si no sabes por qué.',
  missingTitle: 'Lo que falta en tu ficha',
  missingHours:
    'Tu horario habitual, para que los visitantes sepan cuándo venir.',
  missingPick:
    'Una recomendación tuya: algo que le dirías a alguien que viene por primera vez.',
  missingPhoto: 'Una foto de tu comercio.',
  todayTitle: 'Hoy, {{date}}',
  todayUsual: 'Abierto, horario habitual',
  todayClosed: 'Cerrado hoy',
  todayDifferent: 'Otro horario hoy',
  todaySave: 'Guardar el horario de hoy',
  todayNowUsual: 'Los visitantes ven tu horario habitual hoy: {{hours}}.',
  todayNowClosed: 'Los visitantes te ven cerrado hoy.',
  todayNowHours: 'Los visitantes ven este horario hoy: {{hours}}.',
  todayNeedsHours:
    'Primero agrega tu horario habitual. Después puedes cambiar el de hoy.',
  closedAllDay: 'cerrado',
  hoursTitle: 'Horario habitual',
  hoursHint: 'Los cambios aparecen en la app en cuanto guardas.',
  closed: 'Cerrado',
  opens: 'Abre',
  closes: 'Cierra',
  overnight: 'Cierra después de medianoche',
  addHours: 'Agregar otro horario',
  removeHours: 'Quitar este horario',
  saveHours: 'Guardar horario',
  hoursSaved: 'Guardado. Los visitantes ya ven el horario nuevo.',
  todaySaved: 'Guardado. Los visitantes ven esto hoy.',
  errMissingTime: 'Pon las dos horas o marca el día como cerrado.',
  errCloseBeforeOpen:
    'La hora de cierre tiene que ser después de la de apertura. Si cierras después de medianoche, marca la casilla.',
  errOvernightTooLong:
    'Después de medianoche, la hora de cierre tiene que ser antes de la de apertura.',
  errOverlap: 'Este horario se cruza con el de arriba.',
  errTooMany: 'Tres horarios por día como máximo.',
  errFixHours: 'Corrige los horarios marcados y guarda de nuevo.',
  pickTitle: 'Recomendación del dueño',
  pickHint:
    'Algo que le dirías a alguien que viene por primera vez. Hasta 280 caracteres.',
  pickNow: 'En la app ahora: “{{text}}”',
  pickSend: 'Enviar para revisión',
  pickEmpty: 'Primero escribe tu recomendación.',
  photoTitle: 'Foto',
  photoHint:
    'Una foto que tomaste de tu comercio. La hacemos más pequeña antes de enviarla.',
  photoNow:
    'Tu comercio ya tiene foto en la app. Una nueva la reemplaza cuando se apruebe.',
  photoChoose: 'Elegir una foto',
  photoSending: 'Enviando tu foto…',
  photoNotImage:
    'Ese archivo no es una foto que podamos usar. Elige un JPEG o PNG.',
  sentForReview: 'Enviado. Aparece en la app cuando el equipo lo revise.',
  pendingPick: 'Tu recomendación espera la revisión del equipo.',
  pendingPhoto: 'Tu foto espera la revisión del equipo.',
  weekTitle: 'Esta semana',
  weekCheckins_one: '{{count}} visitante registró su visita.',
  weekCheckins_other: '{{count}} visitantes registraron su visita.',
  weekAdded_one: '{{count}} visitante te agregó a su día.',
  weekAdded_other: '{{count}} visitantes te agregaron a su día.',
  weekCorridor:
    'En {{shops}} comercios del corredor: {{count}} visitas registradas.',
  tooManyChanges:
    'Son muchos cambios en una hora. Espera un rato e inténtalo de nuevo.',
  saveFailed: 'No se guardó. Inténtalo de nuevo.',
  privateNote: 'Esta página es solo para ti. No compartas el enlace.',
  sourceNote:
    'Tu ficha empezó con datos de OpenStreetMap y del registro de negocios de LA.',
  osmCredit: '© colaboradores de OpenStreetMap',
  dayNames: 'domingo,lunes,martes,miércoles,jueves,viernes,sábado',
  cardTitle: 'Actualiza {{shop}} en You See LA',
  cardSteps:
    'Escanea esto con la cámara de tu teléfono. Puedes cambiar tu horario, cerrar por un día y enviar tu recomendación y una foto.',
  cardPrivate:
    'Guarda esta tarjeta en privado: cualquiera que la tenga puede cambiar tu ficha. Si la pierdes, avísale al equipo y la cancelamos.',
};

const messages: Record<Locale, Messages> = { en, es };

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
  );
}

/** The first of the browser's languages we have, or English. */
export function pickLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const code = language.toLowerCase().split('-')[0];
    if (isLocale(code)) return code;
  }
  return 'en';
}

export type Vars = Record<string, string | number>;

export function translate(
  locale: Locale,
  key: MessageKey,
  vars: Vars = {},
): string {
  return messages[locale][key].replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
    String(vars[name] ?? ''),
  );
}

/** Plural keys end in _one and _other. */
export function plural(
  locale: Locale,
  key: 'weekCheckins' | 'weekAdded',
  count: number,
): string {
  const form =
    new Intl.PluralRules(locale).select(count) === 'one' ? 'one' : 'other';
  return translate(locale, `${key}_${form}`, { count });
}

export function dayName(locale: Locale, day: number): string {
  return messages[locale].dayNames.split(',')[day] ?? '';
}

/** Every key filled in every language: checked by the tests. */
export function missingKeys(): string[] {
  return LOCALES.flatMap((locale) =>
    (Object.keys(en) as MessageKey[])
      .filter((key) => !messages[locale][key]?.trim())
      .map((key) => `${locale}.${key}`),
  );
}
