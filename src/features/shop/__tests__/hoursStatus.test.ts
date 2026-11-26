import { everyDay } from '@/domain/__testutils__/helpers';
import { directionsUrl } from '../directions';
import { hoursStatus } from '../hoursStatus';

const at = (time: string) => new Date(`2028-07-22T${time}:00-07:00`);
const tenToSix = everyDay(600, 1080);

describe('hoursStatus', () => {
  it('is open with a closing time', () => {
    expect(hoursStatus(tenToSix, at('12:00'))).toEqual({
      kind: 'open',
      closes: at('18:00'),
    });
  });

  it('closes soon in the last half hour', () => {
    expect(hoursStatus(tenToSix, at('17:40'))).toEqual({
      kind: 'closing-soon',
      closes: at('18:00'),
    });
  });

  it('is closed and says when it opens later today', () => {
    expect(hoursStatus(tenToSix, at('08:00'))).toEqual({
      kind: 'closed',
      opens: at('10:00'),
    });
  });

  it('is closed and says when it opens on a later day', () => {
    expect(hoursStatus(tenToSix, at('19:00'))).toEqual({
      kind: 'closed',
      opens: new Date('2028-07-23T10:00:00-07:00'),
    });
  });

  it('stays unknown when hours are not listed', () => {
    expect(hoursStatus(null, at('12:00'))).toEqual({ kind: 'unknown' });
  });
});

describe('directionsUrl', () => {
  const point = { lat: 33.9574, lng: -118.3455 };

  it('opens Apple Maps in walking mode on iOS', () => {
    expect(directionsUrl('ios', point)).toBe(
      'https://maps.apple.com/?daddr=33.9574,-118.3455&dirflg=w',
    );
  });

  it('opens Google Maps in walking mode on Android', () => {
    expect(directionsUrl('android', point)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=33.9574,-118.3455&travelmode=walking',
    );
  });
});
