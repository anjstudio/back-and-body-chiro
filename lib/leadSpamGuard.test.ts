import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkLeadSpam,
  isGibberishName,
  isMonitoringCanary,
  isSpoofedChromeUa,
  isValidNanpPhone,
  isTorExitIp,
  __resetTorCacheForTests,
} from './leadSpamGuard.ts';

const ALLOWED = ['https://backandbodydoc.com', 'https://www.backandbodydoc.com'];
const REAL_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
const SPOOFED_BOT_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Safari/537.36';
const TOR_SET = new Set(['185.220.101.158', '185.220.100.241', '192.42.116.16', '23.128.248.163']);

describe('isValidNanpPhone', () => {
  it('accepts valid US and Canadian NANP numbers', () => {
    for (const ph of [
      '(586) 876-7396',
      '248-662-6987',
      '5138230278',
      '+1 (772) 240-1734',
      '1-336-318-5545',
      '519-255-1234',
      '(416) 967-1111',
      '586-207-1624 ext 12',
    ]) {
      assert.equal(isValidNanpPhone(ph), true, `expected valid: ${ph}`);
    }
  });

  it('rejects Faker.js unassigned NPAs, invalid exchanges, non-US, and 555-5555', () => {
    for (const ph of [
      '16946847509',
      '17390111296',
      '18824830987',
      '10048095503',
      '12490527531',
      '(392) 994-6171',
      '(435) 087-2509',
      '(627) 435-6367',
      '(214)555-5555',
      '555-555-0142',
      '+491637830812',
      '1111111111',
      '12345',
    ]) {
      assert.equal(isValidNanpPhone(ph), false, `expected invalid: ${ph}`);
    }
  });
});

describe('isSpoofedChromeUa', () => {
  it('flags non-zero Chrome >=110 build numbers and allows real reduced UAs', () => {
    assert.equal(isSpoofedChromeUa(SPOOFED_BOT_UA), true);
    assert.equal(isSpoofedChromeUa('Mozilla/5.0 Chrome/152.0.7977.54 Safari/537.36'), true);
    assert.equal(isSpoofedChromeUa(REAL_UA), false);
    assert.equal(isSpoofedChromeUa(MOBILE_UA), false);
    assert.equal(
      isSpoofedChromeUa(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1',
      ),
      false,
    );
  });
});

describe('isGibberishName', () => {
  it('allows real multi-cultural names including Polish and German surnames', () => {
    for (const n of [
      'Mounika Maddipatla',
      'John ReBant',
      'Laurie Rudolph',
      'Bradley Krawczyk',
      'Rob Neuenschwander',
      'Chris Niedzinski',
      'Yaxaira Almeida',
      'Mandee Pritchard',
      'Addisyn Ricafrente',
      'Janelle Conant',
      'Keny Phan',
      "O'Brien",
      'Jean-Luc Picard',
    ]) {
      assert.equal(isGibberishName(n), false, `should allow real name: ${n}`);
    }
  });

  it('flags gibberish bot names, URLs, digits, and consonant dumps', () => {
    for (const n of ['Zpvg Utexx', 'Qvqnhw Vkmqcwas', 'https://spam.ru', 'John123', 'aaaa bbbb']) {
      assert.equal(isGibberishName(n), true, `should flag gibberish: ${n}`);
    }
  });
});

describe('checkLeadSpam end-to-end', () => {
  const now = 1_796_400_000_000;

  it('allows real patients including slightly fast client clocks', async () => {
    const res1 = await checkLeadSpam({
      body: {
        firstName: 'Mounika',
        lastName: 'Maddipatla',
        email: 'mnpriya6@gmail.com',
        phone: '2486626987',
        hp: '',
        form_ts: now - 26_000,
        fill_ms: 26_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: MOBILE_UA,
      clientIp: '172.56.125.206',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(res1.action, 'allow');

    const resSkew = await checkLeadSpam({
      body: {
        firstName: 'John',
        lastName: 'ReBant',
        email: 'jrebant@gmail.com',
        phone: '5868767396',
        hp: '',
        form_ts: now + 10_000,
        fill_ms: 15_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: REAL_UA,
      clientIp: '68.42.98.177',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(resSkew.action, 'allow');
  });

  it('allows FormE2E monitoring canaries and blocks fake test_mode', async () => {
    const canary = await checkLeadSpam({
      body: {
        firstName: 'Test',
        lastName: 'Canary',
        email: '65ce77c7@chiroflow.internal',
        phone: '5555550142',
        test_mode: '1',
      },
      origin: '',
      referer: '',
      userAgent: 'curl/8.5.0',
      clientIp: '185.220.101.158',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(isMonitoringCanary({ email: '65ce77c7@chiroflow.internal', test_mode: '1' }), true);
    assert.equal(canary.action, 'allow');

    const fakeCanary = await checkLeadSpam({
      body: {
        firstName: 'Bot',
        lastName: 'Attacker',
        email: 'evil@gmail.com',
        phone: '5868767396',
        test_mode: '1',
      },
      origin: '',
      referer: '',
      userAgent: 'curl/8.5.0',
      clientIp: '1.2.3.4',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(fakeCanary.action, 'silent_drop');
  });

  it('silent-drops Tor Playwright bots even with valid-looking area code and 18s wait', async () => {
    const bot1 = await checkLeadSpam({
      body: {
        firstName: 'Grace',
        lastName: 'Romaguera',
        email: 'aimicuba@yahoo.it',
        phone: '19398266382',
        hp: '',
        form_ts: now - 18_000,
        fill_ms: 18_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: SPOOFED_BOT_UA,
      clientIp: '192.42.116.16',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(bot1.action, 'silent_drop');

    const botTorOnly = await checkLeadSpam({
      body: {
        firstName: 'Grace',
        lastName: 'Romaguera',
        email: 'aimicuba@yahoo.it',
        phone: '19398266382',
        hp: '',
        form_ts: now - 18_000,
        fill_ms: 18_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: REAL_UA,
      clientIp: '192.42.116.16',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(botTorOnly.action, 'silent_drop');
    assert.equal(botTorOnly.reason, 'tor_exit');
  });

  it('silent-drops missing form_ts, honeypot, bad origin, fast submit, and disposable emails', async () => {
    const base = {
      body: {
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@gmail.com',
        phone: '5868767396',
        hp: '',
        form_ts: now - 10_000,
        fill_ms: 10_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: REAL_UA,
      clientIp: '68.42.98.177',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    };

    assert.equal(
      (await checkLeadSpam({ ...base, body: { ...base.body, form_ts: undefined, fill_ms: undefined } })).reason,
      'missing_form_ts',
    );
    assert.equal((await checkLeadSpam({ ...base, body: { ...base.body, hp: 'http://spam' } })).reason, 'honeypot');
    assert.equal(
      (await checkLeadSpam({ ...base, body: { ...base.body, fill_ms: 800, form_ts: now - 800 } })).reason,
      'bad_timing',
    );
    assert.equal(
      (await checkLeadSpam({ ...base, origin: 'https://evil.example', referer: '' })).reason,
      'bad_origin',
    );
    assert.equal(
      (await checkLeadSpam({ ...base, body: { ...base.body, email: 'x@mailinator.com' } })).reason,
      'disposable_email',
    );
  });

  it('returns user-friendly reject_400 on invalid phone from a real browser', async () => {
    const res = await checkLeadSpam({
      body: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@gmail.com',
        phone: '(214)555-5555',
        hp: '',
        form_ts: now - 10_000,
        fill_ms: 10_000,
      },
      origin: 'https://backandbodydoc.com',
      referer: 'https://backandbodydoc.com/',
      userAgent: REAL_UA,
      clientIp: '68.42.98.177',
      allowedOrigins: ALLOWED,
      now,
      torSet: TOR_SET,
    });
    assert.equal(res.action, 'reject_400');
    assert.equal(res.reason, 'invalid_phone');
    assert.match(res.error || '', /valid 10-digit/i);
  });

  it('fails open if Tor bulk exit list upstream errors or times out', async () => {
    __resetTorCacheForTests();
    const failFetch = (async () => {
      throw new Error('network down');
    }) as unknown as typeof fetch;
    assert.equal(await isTorExitIp('185.220.101.158', { fetchImpl: failFetch }), false);
    __resetTorCacheForTests();
  });
});
