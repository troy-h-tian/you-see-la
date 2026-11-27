// The page in a browser-like DOM. jest-expo's own setup rules out Jest's jsdom environment, so the
// test builds one window and lends its document to the page.
import { JSDOM } from 'jsdom';
import { OwnerError, type OwnerApi, type OwnerPage } from '../api';
import { mountOwnerPage } from '../app';
import type { Period, WeeklyHours } from '../hours';
import { fixturePage } from '../__fixtures__/page';

const week = {
  0: [],
  1: [{ open: 540, close: 1020 }],
  2: [{ open: 540, close: 1020 }],
  3: [{ open: 540, close: 1020 }],
  4: [{ open: 540, close: 1020 }],
  5: [{ open: 540, close: 1560 }],
  6: [],
};

function fakeApi(page: OwnerPage = fixturePage): jest.Mocked<OwnerApi> {
  return {
    page: jest.fn(() => Promise.resolve(page)),
    setHours: jest.fn((_hours: WeeklyHours) => Promise.resolve()),
    setToday: jest.fn((_periods: Period[] | null) => Promise.resolve()),
    suggestPick: jest.fn((_text: string) => Promise.resolve()),
    addPhoto: jest.fn((_jpeg: Blob) => Promise.resolve()),
  };
}

const dom = new JSDOM('<!doctype html><html><body></body></html>');
const { window } = dom;
Object.assign(globalThis, {
  document: window.document,
  Event: window.Event,
  File: window.File,
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(
  api: OwnerApi | null,
  languages = ['en-US'],
  problem?: 'invalid' | 'notConfigured',
) {
  document.body.innerHTML = '<div id="app"></div>';
  const root = document.getElementById('app')!;
  await mountOwnerPage(root, {
    api,
    problem,
    languages,
    resize: (file) => Promise.resolve(file),
  }).ready;
  return root;
}

const buttonNamed = (root: HTMLElement, name: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === name)!;
const text = (root: HTMLElement) => root.textContent ?? '';
function setTime(root: HTMLElement, id: string, value: string) {
  const input = root.querySelector<HTMLInputElement>(`#${id}`)!;
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

describe('owner page', () => {
  it('opens in the owner’s language and switches both ways', async () => {
    const root = await mount(fakeApi({ ...fixturePage, language: 'es' }));
    expect(root.querySelector('h1')!.textContent).toBe(
      'Tu comercio en You See LA',
    );
    expect(document.documentElement.lang).toBe('es');
    buttonNamed(root, 'English').click();
    expect(root.querySelector('h1')!.textContent).toBe(
      'Your shop on You See LA',
    );
    expect(document.documentElement.lang).toBe('en');
    expect(buttonNamed(root, 'English').getAttribute('aria-pressed')).toBe(
      'true',
    );
    buttonNamed(root, 'Español').click();
    expect(text(root)).toContain('Horario habitual');
  });

  it('shows a plain error for a bad link and nothing to edit', async () => {
    const api = fakeApi();
    api.page.mockRejectedValue(new OwnerError('invalid_link'));
    const root = await mount(api);
    expect(text(root)).toContain("This link doesn't work");
    expect(root.querySelector('input')).toBeNull();
    const missing = await mount(null, ['es'], 'invalid');
    expect(text(missing)).toContain('Este enlace no funciona');
  });

  it('offers a retry when the network fails', async () => {
    const api = fakeApi();
    api.page.mockRejectedValueOnce(new OwnerError('network'));
    const root = await mount(api);
    expect(text(root)).toContain("We couldn't reach You See LA");
    buttonNamed(root, 'Try again').click();
    await flush();
    expect(text(root)).toContain('Fixture Records Co.');
  });

  it('lists what the import left empty, and puts those sections first', async () => {
    const root = await mount(fakeApi());
    expect(text(root)).toContain('Still missing from your listing');
    const headings = [...root.querySelectorAll('h2')].map((h) => h.textContent);
    expect(headings.slice(0, 4)).toEqual([
      'Still missing from your listing',
      'Usual hours',
      "Owner's pick",
      'Photo',
    ]);
    expect(text(root)).toContain('Add your usual hours first.');
  });

  it('refuses hours that close before they open, and saves past-midnight hours', async () => {
    const api = fakeApi();
    const root = await mount(api);
    for (const day of [0, 2, 3, 4, 5, 6]) {
      root.querySelector<HTMLInputElement>(`#hours-${day}-closed`)!.click();
    }
    setTime(root, 'hours-1-0-open', '17:00');
    setTime(root, 'hours-1-0-close', '09:00');
    buttonNamed(root, 'Save hours').click();
    expect(api.setHours).not.toHaveBeenCalled();
    expect(text(root)).toContain('Closing has to be after opening.');

    setTime(root, 'hours-1-0-open', '20:00');
    setTime(root, 'hours-1-0-close', '02:00');
    root.querySelector<HTMLInputElement>('#hours-1-0-overnight')!.click();
    buttonNamed(root, 'Save hours').click();
    await flush();
    expect(api.setHours).toHaveBeenCalledWith({
      0: [],
      1: [{ open: 1200, close: 1560 }],
      2: [],
      3: [],
      4: [],
      5: [],
      6: [],
    });
    expect(text(root)).toContain('Saved. Visitors see the new hours now.');
  });

  it('closes for today and sets different hours for today', async () => {
    const api = fakeApi({
      ...fixturePage,
      shop: { ...fixturePage.shop, hours: week },
    });
    const root = await mount(api);
    expect(text(root)).toContain('Today, Friday, November 27');
    expect(text(root)).toContain(
      'Visitors see your usual hours today: 9:00 AM – 2:00 AM.',
    );
    buttonNamed(root, 'Closed today').click();
    await flush();
    expect(api.setToday).toHaveBeenCalledWith([]);
    buttonNamed(root, 'Different hours today').click();
    setTime(root, 'today-0-open', '12:00');
    setTime(root, 'today-0-close', '15:00');
    buttonNamed(root, 'Save today’s hours').click();
    await flush();
    expect(api.setToday).toHaveBeenLastCalledWith([{ open: 720, close: 900 }]);
  });

  it('sends a pick and a photo for review, and says a busy link should wait', async () => {
    const api = fakeApi();
    const root = await mount(api);
    buttonNamed(root, 'Send for review').click();
    expect(text(root)).toContain('Write your pick first.');
    const area = root.querySelector<HTMLTextAreaElement>('#pick-text')!;
    area.value = '  Try the jazz shelf ';
    area.dispatchEvent(new Event('input'));
    buttonNamed(root, 'Send for review').click();
    await flush();
    expect(api.suggestPick).toHaveBeenCalledWith('Try the jazz shelf');
    expect(text(root)).toContain(
      'Sent. It shows in the app once the team checks it.',
    );

    const file = new File(['x'], 'shop.jpg', { type: 'image/jpeg' });
    const input = root.querySelector<HTMLInputElement>('#photo-file')!;
    Object.defineProperty(input, 'files', { value: [file] });
    input.dispatchEvent(new Event('change'));
    await flush();
    expect(api.addPhoto).toHaveBeenCalledWith(file);

    api.suggestPick.mockRejectedValue(new OwnerError('too_many_changes'));
    area.value = 'Another';
    area.dispatchEvent(new Event('input'));
    buttonNamed(root, 'Send for review').click();
    await flush();
    expect(text(root)).toContain("That's a lot of changes in an hour.");
  });

  it("shows this week's numbers, and the corridor only when there is one", async () => {
    const root = await mount(
      fakeApi({
        ...fixturePage,
        week: { ...fixturePage.week, checkins: 1, added: 4 },
      }),
    );
    expect(text(root)).toContain('1 visitor checked in.');
    expect(text(root)).toContain('4 visitors added you to their day.');
    expect(text(root)).not.toContain('Across');
    const withCorridor = await mount(
      fakeApi({
        ...fixturePage,
        week: { ...fixturePage.week, corridor: { shops: 6, checkins: 30 } },
      }),
    );
    expect(text(withCorridor)).toContain(
      'Across 6 shops on the corridor: 30 check-ins.',
    );
  });

  it('labels every button and keeps the data credit', async () => {
    const root = await mount(fakeApi());
    for (const button of root.querySelectorAll('button'))
      expect(button.textContent?.trim()).not.toBe('');
    for (const input of root.querySelectorAll<HTMLInputElement>(
      'input[type=time]',
    )) {
      expect(input.closest('label')?.textContent).toMatch(/Opens|Closes/);
    }
    expect(text(root)).toContain('© OpenStreetMap contributors');
  });
});
