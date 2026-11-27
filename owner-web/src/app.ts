// The owner page: one shop, its hours today and every week, the owner's pick, a photo, and this
// week's numbers. Everything is drawn from a plain model; a change redraws the page.
import { OwnerError, type OwnerApi, type OwnerPage } from './api';
import {
  DAY_ORDER,
  MAX_PERIODS,
  dayFromForm,
  describePeriods,
  emptyPeriod,
  weekFromForm,
  weekToForm,
  type Day,
  type DayForm,
  type PeriodErrors,
  type PeriodForm,
  type WeekForm,
} from './hours';
import {
  LANGUAGE_NAMES,
  LOCALES,
  dayName,
  pickLocale,
  plural,
  translate,
  type Locale,
  type MessageKey,
  type Vars,
} from './i18n';
import { NotAPhotoError } from './photo';

type Phase = 'loading' | 'ready' | 'invalid' | 'network' | 'notConfigured';
type SectionId = 'today' | 'hours' | 'pick' | 'photo';
interface Status {
  tone: 'ok' | 'error' | 'info';
  key: MessageKey;
}

interface Model {
  locale: Locale;
  localeChosen: boolean;
  phase: Phase;
  page: OwnerPage | null;
  week: WeekForm;
  weekErrors: Partial<Record<Day, PeriodErrors>>;
  todayDifferent: boolean;
  todayForm: DayForm;
  todayErrors: PeriodErrors;
  pickText: string;
  status: Partial<Record<SectionId, Status>>;
  busy: SectionId | null;
}

export interface MountOptions {
  /** null when the page has no token or no backend settings; `problem` says which. */
  api: OwnerApi | null;
  problem?: 'invalid' | 'notConfigured';
  languages: readonly string[];
  resize: (file: Blob) => Promise<Blob>;
}

type Child = Node | string | null | false | undefined;
interface Props {
  className?: string;
  attrs?: Record<string, string>;
  on?: Record<string, (event: Event) => void>;
}

function h(
  tag: string,
  props: Props = {},
  children: Child[] = [],
): HTMLElement {
  const node = document.createElement(tag);
  if (props.className) node.className = props.className;
  for (const [name, value] of Object.entries(props.attrs ?? {}))
    node.setAttribute(name, value);
  for (const [name, handler] of Object.entries(props.on ?? {}))
    node.addEventListener(name, handler);
  for (const child of children) {
    if (child === null || child === false || child === undefined) continue;
    node.append(child);
  }
  return node;
}

export function mountOwnerPage(
  root: HTMLElement,
  options: MountOptions,
): { ready: Promise<void> } {
  const model: Model = {
    locale: pickLocale(options.languages),
    localeChosen: false,
    phase: options.api ? 'loading' : (options.problem ?? 'invalid'),
    page: null,
    week: weekToForm(null),
    weekErrors: {},
    todayDifferent: false,
    todayForm: { closed: false, periods: [emptyPeriod()] },
    todayErrors: [],
    pickText: '',
    status: {},
    busy: null,
  };
  const t = (key: MessageKey, vars?: Vars) =>
    translate(model.locale, key, vars);

  async function load() {
    if (!options.api) return;
    try {
      const page = await options.api.page();
      model.page = page;
      model.week = weekToForm(page.shop.hours);
      model.weekErrors = {};
      if (!model.localeChosen) model.locale = page.language;
      model.phase = 'ready';
    } catch (error) {
      model.phase =
        error instanceof OwnerError && error.kind === 'invalid_link'
          ? 'invalid'
          : 'network';
    }
    render();
  }

  async function run(
    section: SectionId,
    action: () => Promise<void>,
    done: MessageKey,
  ) {
    model.busy = section;
    render();
    try {
      await action();
      model.status[section] = { tone: 'ok', key: done };
      await load();
    } catch (error) {
      const kind = error instanceof OwnerError ? error.kind : null;
      if (kind === 'invalid_link') model.phase = 'invalid';
      model.status[section] = {
        tone: 'error',
        key:
          error instanceof NotAPhotoError
            ? 'photoNotImage'
            : kind === 'too_many_changes'
              ? 'tooManyChanges'
              : kind === 'hours_first'
                ? 'todayNeedsHours'
                : 'saveFailed',
      };
    } finally {
      model.busy = null;
      render();
    }
  }

  const button = (
    label: string,
    onClick: () => void,
    {
      kind = 'secondary',
      pressed,
      disabled,
    }: {
      kind?: 'primary' | 'secondary' | 'quiet';
      pressed?: boolean;
      disabled?: boolean;
    } = {},
  ) => {
    const node = h(
      'button',
      {
        className: `button button-${kind}`,
        attrs: {
          type: 'button',
          ...(pressed === undefined ? {} : { 'aria-pressed': String(pressed) }),
        },
        on: { click: onClick },
      },
      [label],
    );
    if (disabled) (node as HTMLButtonElement).disabled = true;
    return node;
  };

  const statusLine = (section: SectionId) => {
    const status = model.status[section];
    return h(
      'p',
      {
        className: `status status-${status?.tone ?? 'info'}`,
        attrs: { role: 'status' },
      },
      [
        model.busy === section && section === 'photo'
          ? t('photoSending')
          : status
            ? t(status.key)
            : '',
      ],
    );
  };

  function periodRow(
    id: string,
    period: PeriodForm,
    error: MessageKey | null | undefined,
    onRemove: (() => void) | null,
  ) {
    const time = (field: 'open' | 'close', label: MessageKey) =>
      h('label', { className: 'field' }, [
        h('span', { className: 'field-label' }, [t(label)]),
        h('input', {
          attrs: {
            type: 'time',
            id: `${id}-${field}`,
            value: period[field],
            step: '300',
          },
          on: {
            input: (event) => {
              period[field] = (event.target as HTMLInputElement).value;
            },
          },
        }),
      ]);
    const overnight = h('input', {
      attrs: { type: 'checkbox', id: `${id}-overnight` },
      on: {
        change: (event) => {
          period.overnight = (event.target as HTMLInputElement).checked;
        },
      },
    }) as HTMLInputElement;
    overnight.checked = period.overnight;
    return h('div', { className: `period${error ? ' period-error' : ''}` }, [
      h('div', { className: 'period-times' }, [
        time('open', 'opens'),
        time('close', 'closes'),
      ]),
      h('label', { className: 'check' }, [
        overnight,
        h('span', {}, [t('overnight')]),
      ]),
      error ? h('p', { className: 'field-error' }, [t(error)]) : null,
      onRemove ? button(t('removeHours'), onRemove, { kind: 'quiet' }) : null,
    ]);
  }

  function periodList(
    id: string,
    day: DayForm,
    errors: PeriodErrors | undefined,
  ) {
    return [
      ...day.periods.map((period, index) =>
        periodRow(
          `${id}-${index}`,
          period,
          errors?.[index],
          day.periods.length > 1
            ? () => {
                day.periods.splice(index, 1);
                render();
              }
            : null,
        ),
      ),
      day.periods.length < MAX_PERIODS
        ? button(
            t('addHours'),
            () => {
              day.periods.push(emptyPeriod());
              render();
            },
            { kind: 'quiet' },
          )
        : null,
    ];
  }

  function todaySection(page: OwnerPage) {
    const children: Child[] = [];
    const todayDate = new Date(`${page.today}T12:00:00Z`);
    const title = new Intl.DateTimeFormat(model.locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(todayDate);
    const hours = page.shop.hours;
    if (!hours) {
      children.push(h('p', {}, [t('todayNeedsHours')]));
    } else {
      const usual = hours[todayDate.getUTCDay() as Day];
      const special =
        page.shop.specialDay?.date === page.today ? page.shop.specialDay : null;
      const describe = (periods: typeof usual) =>
        periods.length
          ? describePeriods(periods, model.locale)
          : t('closedAllDay');
      children.push(
        h('p', { className: 'now' }, [
          special
            ? special.periods.length
              ? t('todayNowHours', { hours: describe(special.periods) })
              : t('todayNowClosed')
            : t('todayNowUsual', { hours: describe(usual) }),
        ]),
        h('div', { className: 'choices' }, [
          button(
            t('todayUsual'),
            () => {
              model.todayDifferent = false;
              void run(
                'today',
                () => options.api!.setToday(null),
                'todaySaved',
              );
            },
            { pressed: !special, disabled: model.busy !== null },
          ),
          button(
            t('todayClosed'),
            () => {
              model.todayDifferent = false;
              void run('today', () => options.api!.setToday([]), 'todaySaved');
            },
            {
              pressed: special?.periods.length === 0,
              disabled: model.busy !== null,
            },
          ),
          button(
            t('todayDifferent'),
            () => {
              model.todayDifferent = true;
              render();
            },
            {
              pressed:
                model.todayDifferent || (special?.periods.length ?? 0) > 0,
            },
          ),
        ]),
      );
      if (model.todayDifferent) {
        children.push(
          ...periodList('today', model.todayForm, model.todayErrors),
          button(
            t('todaySave'),
            () => {
              const result = dayFromForm(model.todayForm);
              model.todayErrors = result.errors;
              if (!result.periods) {
                model.status.today = { tone: 'error', key: 'errFixHours' };
                render();
                return;
              }
              const periods = result.periods;
              void run(
                'today',
                () => options.api!.setToday(periods),
                'todaySaved',
              ).then(() => {
                if (model.status.today?.tone === 'ok')
                  model.todayDifferent = false;
                render();
              });
            },
            { kind: 'primary', disabled: model.busy !== null },
          ),
        );
      }
    }
    return section('today', t('todayTitle', { date: title }), children);
  }

  function hoursSection() {
    const days = DAY_ORDER.map((day) => {
      const form = model.week[day];
      const closed = h('input', {
        attrs: { type: 'checkbox', id: `hours-${day}-closed` },
        on: {
          change: (event) => {
            form.closed = (event.target as HTMLInputElement).checked;
            render();
          },
        },
      }) as HTMLInputElement;
      closed.checked = form.closed;
      return h('fieldset', { className: 'day' }, [
        h('legend', {}, [dayName(model.locale, day)]),
        h('label', { className: 'check' }, [
          closed,
          h('span', {}, [t('closed')]),
        ]),
        ...(form.closed
          ? []
          : periodList(`hours-${day}`, form, model.weekErrors[day])),
      ]);
    });
    return section('hours', t('hoursTitle'), [
      h('p', { className: 'hint' }, [t('hoursHint')]),
      ...days,
      button(
        t('saveHours'),
        () => {
          const result = weekFromForm(model.week);
          model.weekErrors = result.errors;
          if (!result.hours) {
            model.status.hours = { tone: 'error', key: 'errFixHours' };
            render();
            return;
          }
          const hours = result.hours;
          void run('hours', () => options.api!.setHours(hours), 'hoursSaved');
        },
        { kind: 'primary', disabled: model.busy !== null },
      ),
    ]);
  }

  function pickSection(page: OwnerPage) {
    const pick = page.shop.ownersPick;
    const current = pick
      ? (pick[model.locale] ?? pick.en ?? Object.values(pick)[0])
      : null;
    const pending = page.pending.some(
      (change) => change.field === 'owners_pick',
    );
    const text = h('textarea', {
      attrs: { id: 'pick-text', maxlength: '280', rows: '3' },
      on: {
        input: (event) => {
          model.pickText = (event.target as HTMLTextAreaElement).value;
        },
      },
    }) as HTMLTextAreaElement;
    text.value = model.pickText;
    return section('pick', t('pickTitle'), [
      current
        ? h('p', { className: 'now' }, [t('pickNow', { text: current })])
        : null,
      pending ? h('p', { className: 'pending' }, [t('pendingPick')]) : null,
      h('label', { className: 'field', attrs: { for: 'pick-text' } }, [
        h('span', { className: 'field-label' }, [t('pickHint')]),
      ]),
      text,
      button(
        t('pickSend'),
        () => {
          const value = model.pickText.trim();
          if (!value) {
            model.status.pick = { tone: 'error', key: 'pickEmpty' };
            render();
            return;
          }
          void run(
            'pick',
            () => options.api!.suggestPick(value),
            'sentForReview',
          ).then(() => {
            if (model.status.pick?.tone === 'ok') model.pickText = '';
            render();
          });
        },
        { kind: 'primary', disabled: model.busy !== null },
      ),
    ]);
  }

  function photoSection(page: OwnerPage) {
    const pending = page.pending.some((change) => change.field === 'photo');
    const input = h('input', {
      className: 'visually-hidden',
      attrs: { type: 'file', accept: 'image/*', id: 'photo-file' },
      on: {
        change: (event) => {
          const file = (event.target as HTMLInputElement).files?.[0];
          if (!file) return;
          void run(
            'photo',
            async () => options.api!.addPhoto(await options.resize(file)),
            'sentForReview',
          );
        },
      },
    });
    return section('photo', t('photoTitle'), [
      h('p', { className: 'hint' }, [t('photoHint')]),
      page.shop.hasPhoto ? h('p', { className: 'now' }, [t('photoNow')]) : null,
      pending ? h('p', { className: 'pending' }, [t('pendingPhoto')]) : null,
      h(
        'label',
        { className: 'button button-primary', attrs: { for: 'photo-file' } },
        [t('photoChoose')],
      ),
      input,
    ]);
  }

  function weekSection(page: OwnerPage) {
    const { week } = page;
    return h(
      'section',
      { className: 'card', attrs: { 'aria-labelledby': 'week-title' } },
      [
        h('h2', { attrs: { id: 'week-title' } }, [t('weekTitle')]),
        h('p', {}, [plural(model.locale, 'weekCheckins', week.checkins)]),
        week.added === null
          ? null
          : h('p', {}, [plural(model.locale, 'weekAdded', week.added)]),
        week.corridor
          ? h('p', { className: 'hint' }, [
              t('weekCorridor', {
                shops: week.corridor.shops,
                count: week.corridor.checkins,
              }),
            ])
          : null,
      ],
    );
  }

  function section(id: SectionId, title: string, children: Child[]) {
    return h(
      'section',
      { className: 'card', attrs: { 'aria-labelledby': `${id}-title` } },
      [
        h('h2', { attrs: { id: `${id}-title` } }, [title]),
        ...children,
        statusLine(id),
      ],
    );
  }

  function languageSwitch() {
    return h(
      'nav',
      { className: 'languages', attrs: { 'aria-label': t('languageLabel') } },
      LOCALES.map((locale) => {
        const node = button(
          LANGUAGE_NAMES[locale],
          () => {
            model.locale = locale;
            model.localeChosen = true;
            render();
          },
          { pressed: locale === model.locale, kind: 'quiet' },
        );
        node.setAttribute('lang', locale);
        return node;
      }),
    );
  }

  function problem(body: MessageKey, retry: boolean) {
    return h('section', { className: 'card' }, [
      h('h2', {}, [
        body === 'invalidBody' ? t('invalidTitle') : t('pageTitle'),
      ]),
      h('p', {}, [t(body)]),
      retry
        ? button(
            t('retry'),
            () => {
              model.phase = 'loading';
              render();
              void load();
            },
            { kind: 'primary' },
          )
        : null,
    ]);
  }

  function render() {
    document.documentElement.lang = model.locale;
    document.title = t('pageTitle');
    const page = model.page;
    let body: Child[];
    if (model.phase === 'loading')
      body = [h('p', { attrs: { role: 'status' } }, [t('loading')])];
    else if (model.phase === 'invalid') body = [problem('invalidBody', false)];
    else if (model.phase === 'network') body = [problem('networkBody', true)];
    else if (model.phase === 'notConfigured' || !page)
      body = [problem('notConfigured', false)];
    else {
      const missing: { id: SectionId; key: MessageKey }[] = [
        ...(page.shop.hours
          ? []
          : [{ id: 'hours' as const, key: 'missingHours' as const }]),
        ...(page.shop.ownersPick
          ? []
          : [{ id: 'pick' as const, key: 'missingPick' as const }]),
        ...(page.shop.hasPhoto
          ? []
          : [{ id: 'photo' as const, key: 'missingPhoto' as const }]),
      ];
      const builders: Record<SectionId, () => HTMLElement> = {
        today: () => todaySection(page),
        hours: () => hoursSection(),
        pick: () => pickSection(page),
        photo: () => photoSection(page),
      };
      const order: SectionId[] = [
        ...missing.map((item) => item.id),
        ...(['today', 'hours', 'pick', 'photo'] as const).filter(
          (id) => !missing.some((item) => item.id === id),
        ),
      ];
      body = [
        h('div', { className: 'shop' }, [
          h('p', { className: 'shop-name' }, [page.shop.name]),
          h('p', { className: 'hint' }, [
            `${page.shop.address} · ${page.shop.neighborhood}`,
          ]),
        ]),
        page.shop.published
          ? null
          : h('p', { className: 'pending' }, [t('hidden')]),
        missing.length
          ? h(
              'section',
              {
                className: 'card card-missing',
                attrs: { 'aria-labelledby': 'missing-title' },
              },
              [
                h('h2', { attrs: { id: 'missing-title' } }, [
                  t('missingTitle'),
                ]),
                h(
                  'ul',
                  {},
                  missing.map((item) => h('li', {}, [t(item.key)])),
                ),
              ],
            )
          : null,
        ...order.map((id) => builders[id]()),
        weekSection(page),
      ];
    }
    root.replaceChildren(
      h('header', { className: 'top' }, [
        h('h1', {}, [t('pageTitle')]),
        languageSwitch(),
      ]),
      h('main', {}, body),
      h('footer', { className: 'hint' }, [
        h('p', {}, [t('privateNote')]),
        h('p', {}, [t('sourceNote')]),
        h('p', {}, [t('osmCredit')]),
      ]),
    );
  }

  render();
  return { ready: load() };
}
