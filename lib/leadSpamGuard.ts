// Server-side lead spam guard for clinic /api/lead endpoints.
// Defends against headless browsers over Tor, spoofed full-build Chrome UAs,
// direct off-site POSTs, Faker.js invalid NANP phones, honeypots, and speed bots
// while never dropping real patients or ChiroFlow FormE2E monitoring canaries.
// PII rule: callers must log only non-PII reason codes, never lead fields or IPs.

export const NANP_AREA_CODES: ReadonlySet<string> = new Set([
  '201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '212', '213',
  '214', '215', '216', '217', '218', '219', '220', '223', '224', '225', '226', '227',
  '228', '229', '231', '234', '235', '236', '239', '240', '248', '249', '250', '251',
  '252', '253', '254', '256', '260', '262', '263', '267', '269', '270', '272', '274',
  '276', '279', '281', '283', '289', '301', '302', '303', '304', '305', '306', '307',
  '308', '309', '310', '312', '313', '314', '315', '316', '317', '318', '319', '320',
  '321', '323', '324', '325', '326', '327', '329', '330', '331', '332', '334', '336',
  '337', '339', '340', '341', '343', '346', '347', '350', '351', '352', '353', '354',
  '360', '361', '363', '364', '365', '367', '368', '369', '380', '382', '385', '386',
  '401', '402', '403', '404', '405', '406', '407', '408', '409', '410', '412', '413',
  '414', '415', '416', '417', '418', '419', '423', '424', '425', '428', '430', '431',
  '432', '434', '435', '437', '438', '440', '442', '443', '445', '447', '448', '450',
  '458', '463', '464', '468', '469', '470', '471', '472', '474', '475', '478', '479',
  '480', '483', '484', '501', '502', '503', '504', '505', '506', '507', '508', '509',
  '510', '512', '513', '514', '515', '516', '517', '518', '519', '520', '530', '531',
  '534', '539', '540', '541', '548', '551', '557', '559', '561', '562', '563', '564',
  '567', '570', '571', '572', '573', '574', '575', '579', '580', '581', '582', '584',
  '585', '586', '587', '601', '602', '603', '604', '605', '606', '607', '608', '609',
  '610', '612', '613', '614', '615', '616', '617', '618', '619', '620', '623', '624',
  '626', '628', '629', '630', '631', '636', '639', '640', '641', '645', '646', '647',
  '650', '651', '656', '657', '659', '660', '661', '662', '667', '669', '670', '671',
  '672', '678', '680', '681', '682', '683', '684', '689', '701', '702', '703', '704',
  '705', '706', '707', '708', '709', '712', '713', '714', '715', '716', '717', '718',
  '719', '720', '724', '725', '726', '727', '728', '731', '732', '734', '737', '740',
  '742', '743', '747', '753', '754', '757', '760', '762', '763', '765', '769', '770',
  '771', '772', '773', '774', '775', '778', '779', '780', '781', '782', '785', '786',
  '787', '794', '801', '802', '803', '804', '805', '806', '807', '808', '810', '812',
  '813', '814', '815', '816', '817', '818', '819', '825', '828', '830', '831', '832',
  '835', '837', '838', '839', '840', '843', '845', '847', '848', '850', '854', '856',
  '857', '858', '859', '860', '861', '862', '863', '864', '865', '867', '870', '872',
  '873', '878', '901', '902', '903', '904', '905', '906', '907', '908', '909', '910',
  '912', '913', '914', '915', '916', '917', '918', '919', '920', '925', '928', '929',
  '930', '931', '934', '936', '937', '938', '939', '940', '941', '942', '943', '945',
  '947', '948', '949', '951', '952', '954', '956', '959', '970', '971', '972', '973',
  '975', '978', '979', '980', '983', '984', '985', '986', '989',
]);

const BOT_UA_RX =
  /\b(faraday|python-requests|python-urllib|curl|wget|go-http-client|libwww-perl|scrapy|httpclient|okhttp|java\/|ruby|axios|node-fetch|undici|headlesschrome|phantomjs)\b/i;

// Real Chromium >= 110 ships reduced UA ("Chrome/<major>.0.0.0").
// Headless bot UA rotators emit non-zero build/patch tuples (e.g. Chrome/157.0.8103.78).
const SPOOFED_CHROME_UA_RX = /Chrome\/(1[1-9]\d|[2-9]\d\d)\.0\.[1-9]\d*\.\d+/;

const DISPOSABLE_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com',
  '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'temp-mail.io',
  'yopmail.com', 'trashmail.com', 'getnada.com', 'nada.email', 'dispostable.com',
  'maildrop.cc', 'throwawaymail.com', 'fakeinbox.com', 'mailnesia.com',
  'mintemail.com', 'emailondeck.com', 'tempail.com', 'mohmal.com',
  'spamgourmet.com', 'mytemp.email', 'tempmailo.com', 'burnermail.io',
]);

const TOR_EXIT_LIST_URL = 'https://check.torproject.org/torbulkexitlist';
const TOR_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const TOR_FETCH_TIMEOUT_MS = 1500;
const MIN_FILL_MS = 2000;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

let torCache: { set: Set<string>; fetchedAt: number } | null = null;
let torInFlight: Promise<Set<string> | null> | null = null;

export function __resetTorCacheForTests(): void {
  torCache = null;
  torInFlight = null;
}

function str(v: unknown, max = 500): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export function isMonitoringCanary(body: Record<string, unknown>): boolean {
  const email = str(body.email, 200).toLowerCase();
  const tm = String(body.test_mode ?? '').trim().toLowerCase();
  return (
    (tm === '1' || tm === 'true') &&
    (email.endsWith('@chiroflow.internal') || email.endsWith('@chiroflow.ai'))
  );
}

export function isBotUserAgent(ua: string): boolean {
  const trimmed = ua.trim();
  return !trimmed || BOT_UA_RX.test(trimmed);
}

export function isSpoofedChromeUa(ua: string): boolean {
  return SPOOFED_CHROME_UA_RX.test(ua);
}

export function isAllowedOrigin(
  origin: string,
  referer: string,
  allowedOrigins: readonly string[],
): boolean {
  const o = origin.trim().toLowerCase();
  const r = referer.trim().toLowerCase();
  const matches = (val: string) =>
    allowedOrigins.some((a) => val.startsWith(a.toLowerCase())) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app(\/|$)/.test(val) ||
    /^http:\/\/localhost(:\d+)?(\/|$)/.test(val);
  if (o) return matches(o);
  if (r) return matches(r);
  return false;
}

export function isValidNanpPhone(rawPhone: string): boolean {
  const raw = rawPhone.trim().replace(/\s*(?:ext\.?|x|#)\s*\d+\s*$/i, '');
  let digits = raw.replace(/\D/g, '');
  if (/^(?:\+|00)/.test(raw)) {
    const cc = digits.startsWith('00') ? digits.slice(2) : digits;
    if (!cc.startsWith('1')) return false;
    digits = cc.slice(1);
  } else if (digits.length === 11 && digits.startsWith('1')) {
    digits = digits.slice(1);
  }
  if (digits.length !== 10) return false;
  if (/^(\d)\1{9}$/.test(digits)) return false;
  const npa = digits.slice(0, 3);
  const nxx = digits.slice(3, 6);
  const line = digits.slice(6);
  if (!NANP_AREA_CODES.has(npa)) return false;
  if (nxx[0] === '0' || nxx[0] === '1') return false;
  // Reject reserved fictional 555-0100..0199 and 555-5555 numbers
  if (nxx === '555' && (/^01\d\d$/.test(line) || line === '5555')) return false;
  return true;
}

export function isGibberishName(name: string): boolean {
  const n = name.trim().toLowerCase();
  if (!n) return false;
  if (/https?:|www\.|@|\.(com|net|org|ru|xyz)\b/.test(n)) return true;
  if (/\d/.test(n)) return true;
  if (!/\p{L}/u.test(n)) return true;
  if (/[bcdfghjklmnpqrstvwxz]{6,}/.test(n)) return true;
  if (/(.)\1{3,}/.test(n)) return true;
  // Any 4+ letter alphabetic token containing zero vowels (e.g. "Zpvg", "Qvqnhw")
  const tokens = n.split(/[\s'-]+/).map((t) => t.replace(/[^a-z]/g, '')).filter(Boolean);
  for (const tok of tokens) {
    if (tok.length >= 4 && !/[aeiouy]/.test(tok)) return true;
  }
  return false;
}

export function isDisposableEmail(email: string): boolean {
  const domain = email.trim().toLowerCase().split('@')[1] || '';
  return !!domain && DISPOSABLE_EMAIL_DOMAINS.has(domain);
}

function normalizeIp(ip: string): string {
  const first = ip.split(',')[0]?.trim() || '';
  return first.startsWith('::ffff:') ? first.slice(7) : first;
}

async function loadTorExitSet(fetchImpl: typeof fetch): Promise<Set<string> | null> {
  const now = Date.now();
  if (torCache && now - torCache.fetchedAt < TOR_CACHE_TTL_MS) {
    return torCache.set;
  }
  if (torInFlight) return torInFlight;

  torInFlight = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TOR_FETCH_TIMEOUT_MS);
    try {
      const res = await fetchImpl(TOR_EXIT_LIST_URL, {
        method: 'GET',
        signal: ctrl.signal,
      });
      if (!res.ok) return torCache?.set ?? null;
      const text = await res.text();
      const parsed = new Set<string>();
      for (const rawLine of text.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(line)) parsed.add(line);
      }
      if (parsed.size >= 100) {
        torCache = { set: parsed, fetchedAt: Date.now() };
        return parsed;
      }
      return torCache?.set ?? null;
    } catch {
      return torCache?.set ?? null;
    } finally {
      clearTimeout(timer);
      torInFlight = null;
    }
  })();

  return torInFlight;
}

export async function isTorExitIp(
  clientIp: string,
  opts: { fetchImpl?: typeof fetch; torSet?: ReadonlySet<string> } = {},
): Promise<boolean> {
  const ip = normalizeIp(clientIp);
  if (!ip) return false;
  if (opts.torSet) return opts.torSet.has(ip);
  const fetchImpl = opts.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchImpl) return false;
  const set = await loadTorExitSet(fetchImpl);
  return set ? set.has(ip) : false;
}

export interface LeadSpamCheckInput {
  body: Record<string, unknown>;
  origin: string;
  referer: string;
  userAgent: string;
  clientIp: string;
  allowedOrigins: readonly string[];
  now?: number;
  fetchImpl?: typeof fetch;
  torSet?: ReadonlySet<string>;
}

export interface LeadSpamCheckResult {
  action: 'allow' | 'silent_drop' | 'reject_400';
  reason: string | null;
  error?: string;
}

export async function checkLeadSpam(
  input: LeadSpamCheckInput,
): Promise<LeadSpamCheckResult> {
  const { body, origin, referer, userAgent, clientIp, allowedOrigins } = input;
  const now = input.now ?? Date.now();

  if (isMonitoringCanary(body)) {
    return { action: 'allow', reason: null };
  }

  // 1. Honeypot
  if (str(body.hp, 100) || str(body._gotcha, 100)) {
    return { action: 'silent_drop', reason: 'honeypot' };
  }

  // 2. Non-browser HTTP client User-Agent
  if (isBotUserAgent(userAgent)) {
    return { action: 'silent_drop', reason: 'bot_ua' };
  }

  // 3. Spoofed non-zero Chrome >= 110 build UA
  if (isSpoofedChromeUa(userAgent)) {
    return { action: 'silent_drop', reason: 'spoofed_chrome_ua' };
  }

  // 4. Same-origin check (blocks off-site direct API POSTs)
  if (!isAllowedOrigin(origin, referer, allowedOrigins)) {
    return { action: 'silent_drop', reason: 'bad_origin' };
  }

  // 5. Timing trap (requires form_ts; supports clock-skew-safe fill_ms)
  const formTs = typeof body.form_ts === 'number' ? body.form_ts : Number(body.form_ts);
  if (!Number.isFinite(formTs) || formTs <= 0) {
    return { action: 'silent_drop', reason: 'missing_form_ts' };
  }
  const serverElapsed = now - formTs;
  if (serverElapsed < -MAX_CLOCK_SKEW_MS || serverElapsed > MAX_FORM_AGE_MS) {
    return { action: 'silent_drop', reason: 'bad_timing' };
  }
  const hasFillMs = body.fill_ms !== undefined && body.fill_ms !== null && body.fill_ms !== '';
  if (hasFillMs) {
    const fillMs = typeof body.fill_ms === 'number' ? body.fill_ms : Number(body.fill_ms);
    if (!Number.isFinite(fillMs) || fillMs < MIN_FILL_MS || fillMs > MAX_FORM_AGE_MS) {
      return { action: 'silent_drop', reason: 'bad_timing' };
    }
  } else if (serverElapsed < MIN_FILL_MS) {
    return { action: 'silent_drop', reason: 'bad_timing' };
  }

  // 6. Gibberish name
  const fullName =
    str(body.name, 160) ||
    `${str(body.firstName || body.first_name, 80)} ${str(body.lastName || body.last_name, 80)}`.trim();
  if (fullName && isGibberishName(fullName)) {
    return { action: 'silent_drop', reason: 'gibberish_name' };
  }

  // 7. Disposable email
  const email = str(body.email, 200);
  if (email && isDisposableEmail(email)) {
    return { action: 'silent_drop', reason: 'disposable_email' };
  }

  // 8. Live Tor exit node check (fail-open on network/timeout error)
  if (await isTorExitIp(clientIp, { fetchImpl: input.fetchImpl, torSet: input.torSet })) {
    return { action: 'silent_drop', reason: 'tor_exit' };
  }

  // 9. Real-user input validation (returns 400 so real patients can fix typos)
  const phone = str(body.phone, 40);
  if (fullName.length < 2) {
    return { action: 'reject_400', reason: 'invalid_name', error: 'Please enter your name.' };
  }
  if (!isValidNanpPhone(phone)) {
    return {
      action: 'reject_400',
      reason: 'invalid_phone',
      error: 'Please enter a valid 10-digit US or Canada phone number.',
    };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return {
      action: 'reject_400',
      reason: 'invalid_email',
      error: 'Please enter a valid email address.',
    };
  }

  return { action: 'allow', reason: null };
}

