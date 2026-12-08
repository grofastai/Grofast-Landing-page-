import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toNumber, parseInstagram, parseYoutube, parseYoutubeChannel, believable, instagramHandle } from './followers-lib.mjs';
import { readLive } from './live.mjs';

test('Instagram counts are read exactly as Instagram prints them', () => {
  assert.equal(parseInstagram('3,382 Followers, 260 Following, 30 Posts - See Instagram photos'), '3,382');
  assert.equal(parseInstagram('76K Followers, 6,141 Following, 3,009 Posts - See'), '76K');
  assert.equal(parseInstagram('92.5K Followers, 1 Following'), '92.5K');
  assert.equal(parseInstagram('1 Follower, 0 Following'), '1');
  assert.equal(parseInstagram('Log in to Instagram'), null);
  assert.equal(parseInstagram(null), null);
});

test('YouTube subscriber counts are read from the page text', () => {
  assert.equal(parseYoutube('"46.5K subscribers"'), '46.5K');
  assert.equal(parseYoutube('"549 subscribers"'), '549');
  assert.equal(parseYoutube('"1 subscriber"'), '1');
  assert.equal(parseYoutube(undefined), null);
});

test('a channel count is taken from its own handle, not a recommended channel', () => {
  const html = '"content":"‎⁨@experimentgod165⁩ • ⁨127K subscribers⁩"},'
    + '{"label":"KuttyKarthi Vlog @KuttyKarthiVlogs 46.5 thousand subscribers. Go to channel"},'
    + '"content":"‎⁨@KuttyKarthiVlogs⁩ • ⁨46.5K subscribers⁩"';
  assert.equal(parseYoutubeChannel(html, '@KuttyKarthiVlogs'), '46.5K');
  assert.equal(parseYoutubeChannel(html, '@kuttykarthivlogs'), '46.5K');
  assert.equal(parseYoutubeChannel(html, '@MasalaUnlimit'), null);
});

test('a small channel is read from its header label', () => {
  const html = '"subtitle":{"content":"@someoneelse • 127K subscribers"},'
    + '"accessibilityLabel":"549 subscribers, 73 videos"';
  assert.equal(parseYoutubeChannel(html, '@MasalaUnlimit'), '549');
  const other = '"subtitle":{"content":"@someoneelse • 127K subscribers"},'
    + '{"metadataParts":[{"text":{"content":"11 subscribers"},"accessibilityLabel":"11 subscribers"}';
  assert.equal(parseYoutubeChannel(other, '@Grofastdigitalyt'), '11');
});

test('counts convert to numbers for ordering and comparison', () => {
  assert.equal(toNumber('92.5K'), 92500);
  assert.equal(toNumber('3,382'), 3382);
  assert.equal(toNumber('1.2M'), 1200000);
  assert.equal(toNumber('—'), null);
});

test('a reading that collapses is refused as a bad read', () => {
  assert.equal(believable('92.5K', '93K'), true);
  assert.equal(believable('92.5K', '80K'), true);    // a real 13% dip is allowed
  assert.equal(believable('92.5K', '12'), false);    // a login wall is not
  assert.equal(believable(null, '500'), true);       // first reading
  assert.equal(believable('0', '90'), true);
  assert.equal(believable('500', null), false);
});

test('Instagram handles come out of profile URLs', () => {
  assert.equal(instagramHandle('https://www.instagram.com/Manohar_Electricals_Shop'), 'manohar_electricals_shop');
  assert.equal(instagramHandle('https://www.instagram.com/grofast_ai/'), 'grofast_ai');
  assert.equal(instagramHandle(null), null);
});

test('followers.json is well formed and every count parses', () => {
  const live = readLive();
  for (const platform of ['instagram', 'youtube']) {
    for (const [handle, entry] of Object.entries(live[platform])) {
      assert.equal(handle, handle.toLowerCase(), platform + ' key ' + handle + ' must be lower-case');
      assert.notEqual(toNumber(entry.count), null, platform + ' ' + handle + ' has an unparseable count');
      assert.ok(!Number.isNaN(Date.parse(entry.checkedAt)), platform + ' ' + handle + ' has no valid checkedAt');
    }
  }
});

test('a YouTube badge is only drawn with a real count in it', () => {
  const html = readFileSync('index.html', 'utf8');
  const badges = html.match(/<span class="ytbadge"[\s\S]*?ytbadge__n">([^<]*)</g) || [];
  assert.ok(badges.length > 0, 'expected at least one client YouTube badge');
  for (const b of badges) {
    const n = b.match(/ytbadge__n">([^<]*)</)[1];
    assert.notEqual(toNumber(n), null, 'YouTube badge without a count: ' + n);
  }
  for (const n of html.match(/ytchip__n">[^<]*/g) || []) {
    assert.notEqual(toNumber(n.replace(/^ytchip__n">/, '').replace(/ subscribers$/, '')), null, 'channel chip without a count: ' + n);
  }
});
