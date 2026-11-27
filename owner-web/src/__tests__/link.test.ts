import { ownerLink, tokenFromHash } from '../link';

const token = 'A'.repeat(43);

describe('owner links', () => {
  it('puts the token after the #, where it never reaches the server', () => {
    const link = ownerLink('https://example.test/you-see-la/', token);
    expect(link).toBe(`https://example.test/you-see-la/#t=${token}`);
    expect(tokenFromHash(new URL(link).hash)).toBe(token);
  });

  it('ignores a missing or malformed token', () => {
    expect(tokenFromHash('')).toBeNull();
    expect(tokenFromHash('#t=short')).toBeNull();
    expect(tokenFromHash('#t=<script>')).toBeNull();
  });
});
