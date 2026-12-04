const fs = require('node:fs');
const assert = require('node:assert/strict');

const sw = fs.readFileSync('sw.js', 'utf8');
assert.match(sw, /games\/bazargan\/index\.html/);
assert.match(sw, /games\/bazargan\/engine\.js/);
assert.match(sw, /games\/bazargan\/design\/background-mobile\.webp/);
assert.match(sw, /games\/bazargan\/design\/background-desktop\.webp/);
assert.match(sw, /games\/bazargan\/design\/places\/place-16\.webp/);
assert.match(sw, /games\/bazargan/);
console.log('bazargan PWA cache contract: PASS');
