/* ==========================================================
 *  hibp-breached-password.checker.spec.ts : tests unitaires
 *  L'adaptateur HIBP, avec un faux fetch : aucun appel réseau
 * ========================================================== */

import { BreachCheckUnavailableError } from './breached-password.checker.js';
import { HibpBreachedPasswordChecker } from './hibp-breached-password.checker.js';

// L'exemple de la doc de HIBP : SHA-1("password") = 5BAA6 + 1E4C9B93F3F0682250B6CF8331B7EE68FD8
const PASSWORD = 'password';
const SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';

// Une réponse de HIBP : une ligne "SUFFIXE:NOMBRE" par empreinte, séparées par \r\n
function hibpAnswer(...lines: string[]) {
  return new Response(lines.join('\r\n'), { status: 200 });
}

describe('HibpBreachedPasswordChecker', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const checker = new HibpBreachedPasswordChecker();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends only the first 5 characters of the hash, with padding and a timeout', async () => {
    fetchMock.mockResolvedValue(hibpAnswer());

    await checker.isBreached(PASSWORD);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.pwnedpasswords.com/range/5BAA6');
    expect(init?.headers).toMatchObject({ 'Add-Padding': 'true' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('returns true when the suffix is listed with a count above 0', async () => {
    fetchMock.mockResolvedValue(
      hibpAnswer('0018A45C4D1DEF81644B54AB7F969B88D65:1', `${SUFFIX}:3861493`),
    );

    await expect(checker.isBreached(PASSWORD)).resolves.toBe(true);
  });

  it('returns false when the suffix is not listed', async () => {
    fetchMock.mockResolvedValue(
      hibpAnswer('0018A45C4D1DEF81644B54AB7F969B88D65:1'),
    );

    await expect(checker.isBreached(PASSWORD)).resolves.toBe(false);
  });

  it('returns false when the suffix is only a padding line (count 0)', async () => {
    fetchMock.mockResolvedValue(hibpAnswer(`${SUFFIX}:0`));

    await expect(checker.isBreached(PASSWORD)).resolves.toBe(false);
  });

  it('throws BreachCheckUnavailableError when HIBP answers with an error status', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 503 }));

    await expect(checker.isBreached(PASSWORD)).rejects.toBeInstanceOf(
      BreachCheckUnavailableError,
    );
  });

  it('throws BreachCheckUnavailableError when HIBP cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(checker.isBreached(PASSWORD)).rejects.toBeInstanceOf(
      BreachCheckUnavailableError,
    );
  });
});
