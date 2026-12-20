import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAdUrl, isAdUrl, matchesDomainSuffix } from './adblock';

test('blocks known AdGuard and Vietnamese ABPVN ad networks', () => {
  assert.equal(isAdUrl('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'), true);
  assert.equal(isAdUrl('https://media1.admicro.vn/core/adm_tracking.js'), true);
  assert.equal(isAdUrl('https://static.eclick.vn/uploads/banner.js'), true);
  assert.equal(isAdUrl('https://example-news.vn/scripts/banner-ads.js'), true);
  assert.equal(isAdUrl('https://adservice.google.com.vn/adsid/integrator.js'), true);
});

test('blocks internal YouTube ad endpoints while allowing core YouTube pages', () => {
  assert.equal(isAdUrl('https://www.youtube.com/watch?v=jfKfPfyJRdk'), false);
  assert.equal(isAdUrl('https://music.youtube.com/'), false);
  assert.equal(isAdUrl('https://accounts.google.com/ServiceLogin'), false);
  assert.equal(isAdUrl('https://www.youtube.com/api/stats/ads?v=abc'), true);
  assert.equal(isAdUrl('https://www.youtube.com/youtubei/v1/player/ad_break'), true);
});

test('preserves AdGuard YouTube anti-adblock bait rule', () => {
  const res = evaluateAdUrl('https://static.doubleclick.net/instream/ad_status.js');
  assert.equal(res.blocked, false);
  assert.equal(res.ruleType, 'allowlist');
});

test('supports custom user-blocked domains and suffix matching', () => {
  assert.equal(matchesDomainSuffix('sub.tracker.example', ['tracker.example']), true);
  assert.equal(matchesDomainSuffix('faketracker.example', ['tracker.example']), false);
  const res = evaluateAdUrl('https://ads.customsite.vn/pop.js', undefined, ['customsite.vn']);
  assert.equal(res.blocked, true);
  assert.equal(res.ruleType, 'custom');
});
