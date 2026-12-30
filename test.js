// Run: node test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const src = html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const load = crypto => {
  const ctx = { crypto };
  vm.runInNewContext(src + '\nthis.api = { randomInt, clamp, generate, PRESETS, strength };', ctx);
  return ctx.api;
};
const { randomInt, clamp, generate, PRESETS, strength } = load(webcrypto);
const CONSONANT_LIST = 'bcdfghjklmnpqrstvwxz';
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.5, `${a} not near ${b}`);
const many = (settings, check) => { for (let i = 0; i < 3000; i++) check(generate(settings).password); };

assert.ok(!src.includes('Math.random'));

// values at or above the last full multiple of max are thrown away
const queue = [0xffffffff, 7];
const fake = load({ getRandomValues: a => { a[0] = queue.shift(); return a; } });
assert.equal(fake.randomInt(10), 7);
assert.equal(queue.length, 0);
assert.throws(() => load(undefined).generate(PRESETS.memorable));

many(PRESETS.memorable, p => assert.match(p, /^([A-Z][a-z]{1,2}[0-9])([-=~+][A-Z][a-z]{1,2}[0-9]){3}$/));
many(PRESETS.passphrase, p => assert.match(p, /^[a-z]{4,6}( [a-z]{4,6}){3}$/));
many(PRESETS.strong, p => {
  assert.equal(p.length, 20);
  for (const re of [/[A-Z]/, /[a-z]/, /[0-9]/, /[!@#$%^&*\-_=+?]/]) assert.match(p, re);
  assert.match(p, /^[A-Za-z0-9!@#$%^&*\-_=+?]+$/);
});
many(PRESETS.unambiguous, p => { assert.equal(p.length, 16); assert.doesNotMatch(p, /[0O1lI]/); });
many(PRESETS.pin, p => assert.match(p, /^[0-9]{6}$/));
many(PRESETS.apikey, p => assert.match(p, /^[A-Za-z0-9]{32}$/));
many({ ...PRESETS.memorable, noAmbiguous: true }, p => assert.doesNotMatch(p, /[0O1lI]/));
many({ ...PRESETS.passphrase, noAmbiguous: true }, p => assert.doesNotMatch(p, /l/));

// worst case: every syllable comes out short
near(generate(PRESETS.memorable).bits, 50.9);
near(generate(PRESETS.passphrase).bits, 61.6);
near(generate(PRESETS.pin).bits, 19.9);
near(generate(PRESETS.apikey).bits, 190.5);
near(generate(PRESETS.unambiguous).bits, 97.8);
assert.ok(generate(PRESETS.strong).bits < 20 * Math.log2(75));
// exact count: length 4 from four types = 4! * 26 * 26 * 10 * 13 passwords
near(generate({ ...PRESETS.strong, length: 4 }).bits, Math.log2(24 * 26 * 26 * 10 * 13));

assert.equal(clamp('', 4, 128, 20), 20);
assert.equal(clamp('abc', 4, 128, 20), 20);
assert.equal(clamp('2', 4, 128, 20), 4);
assert.equal(clamp('999', 4, 128, 20), 128);
assert.equal(clamp('12.9', 4, 128, 20), 12);
assert.equal(generate({ ...PRESETS.strong, length: 9999 }).password.length, 128);
assert.throws(() => generate({ ...PRESETS.pin, digits: false }));

assert.deepEqual([20, 45, 60, 100].map(strength), ['Weak', 'Fair', 'Strong', 'Very strong']);
// exclusions apply to every style, including title-cased first letters
many({ ...PRESETS.memorable, exclude: 'Bae5-' }, p => assert.doesNotMatch(p, /[Bae5-]/));
many({ ...PRESETS.strong, exclude: 'aA0!' }, p => assert.doesNotMatch(p, /[aA0!]/));
assert.throws(() => generate({ ...PRESETS.pin, exclude: '0123456789' }), /No characters left/);

// own letters and separators
many({ ...PRESETS.memorable, vowels: 'O', consonants: 'ZK', separators: '.a1' }, p => assert.match(p, /^([ZK]o[zk]?\d)(\.[ZK]o[zk]?\d){3}$/));

// advanced: own characters and minimum counts
const adv = { ...PRESETS.memorable, mode: 'advanced', advLength: 12, upperChars: 'XY', lowerChars: '', digitChars: '7', symbolChars: '€X', upperMin: 3, lowerMin: 0, digitMin: 8, symbolMin: 1 };
many(adv, p => { assert.equal(p, [...p].join('')); assert.match(p, /^[XY7€]{12}$/);
  assert.equal(p.match(/[XY]/g).length, 3); assert.equal(p.match(/7/g).length, 8); assert.equal(p.match(/€/g).length, 1); });
// 12!/(3! 8! 1!) arrangements * 2^3 letter choices
near(generate(adv).bits, Math.log2(1980 * 8));
assert.equal(generate({ ...adv, advLength: 999, digitMin: 1 }).password.length, 256);
assert.throws(() => generate({ ...adv, upperMin: 12 }), /more than the length/);

// patterns
const pat = pattern => ({ ...PRESETS.memorable, mode: 'advanced', pattern });
many(pat('[A-Z]{3}-\\d{4}'), p => assert.match(p, /^[A-Z]{3}-\d{4}$/));
many(pat('(\\c\\v\\c\\d-){2}end'), p => assert.match(p, /^([b-df-hj-np-tv-xz][aeiouy][b-df-hj-np-tv-xz]\d-){2}end$/));
many(pat('ID_[a-f0-9]{8}'), p => assert.match(p, /^ID_[a-f0-9]{8}$/));
many(pat('\\[x{2,4}\\]'), p => assert.match(p, /^\[x{2,4}\]$/));
many(pat('[\\d\\]-]{5}'), p => assert.match(p, /^[0-9\]-]{5}$/));
near(generate(pat('[A-Z]{3}-\\d{4}')).bits, 3 * Math.log2(26) + 4 * Math.log2(10));
near(generate(pat('\\d{2,9}')).bits, 2 * Math.log2(10)); // shortest form: never overstated
near(generate(pat('[aa]{8}')).bits, 0);
for (const p of ['a|b', 'a*', 'a+', 'a?', '.', '^a', '[^a]', '[a', '(a', 'a)', '()', '{2}', 'a{3,1}', 'a{x}', 'a\\', '[z-a]', '\\w', 'a{257}', '(a{200}){2}'])
  assert.throws(() => generate(pat(p)), e => e.name === 'UserError', p);
// zero repeats must not get around the size limit and freeze the page
assert.throws(() => generate(pat('((((a{0}){256}){256}){256}){256}')), /more than 256/);

// exact count and even spread, checked against every possible string
const small = { ...adv, advLength: 4, upperChars: 'AB', digitChars: '12', symbolChars: '!', upperMin: 2, digitMin: 1, symbolMin: 0 };
let all = [''];
for (let i = 0; i < 4; i++) all = all.flatMap(p => [...'AB12!'].map(c => p + c));
all = all.filter(p => p.replace(/[^AB]/g, '').length >= 2 && /[12]/.test(p));
near(generate(small).bits, Math.log2(all.length));
const seen = new Map(all.map(p => [p, 0]));
for (let i = 0; i < all.length * 200; i++) { const { password: p } = generate(small); assert.ok(seen.has(p), p); seen.set(p, seen.get(p) + 1); }
const chi = [...seen.values()].reduce((sum, n) => sum + (n - 200) ** 2 / 200, 0);
assert.ok(chi < all.length + 5 * Math.sqrt(2 * all.length), `uneven: ${chi} over ${all.length}`);
// no consonants or vowels left: always an error, never a password with a broken score
for (const exclude of [CONSONANT_LIST, 'aeiouy']) {
  for (let i = 0; i < 200; i++) assert.throws(() => generate({ ...PRESETS.memorable, exclude }), e => e.name === 'UserError');
}
// a pattern that can come out empty is refused
for (const p of ['a{0}', 'a{0,4}', '(a{0}){3}']) assert.throws(() => generate(pat(p)), /empty password/, p);
// an empty separators box means none; letters there are a mistake worth saying
many({ ...PRESETS.memorable, separators: '' }, p => assert.match(p, /^([A-Z][a-z]{1,2}\d){4}$/));
assert.throws(() => generate({ ...PRESETS.memorable, separators: 'ab' }), /must be symbols/);
console.log('all tests passed');
