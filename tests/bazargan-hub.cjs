const fs = require('node:fs');
const assert = require('node:assert/strict');

const index = fs.readFileSync('index.html', 'utf8');
const script = fs.readFileSync('bazargan-hub.js', 'utf8');
const style = fs.readFileSync('bazargan-hub.css', 'utf8');

assert.match(index, /bazargan-hub\.css/);
assert.match(index, /bazargan-hub\.js/);
assert.match(script, /games\/bazargan\/index\.html/);
assert.match(script, /data-bazargan/);
assert.match(script, /bazargan-mark\.svg/);
assert.match(style, /#bazarganOverlay/);
assert.match(style, /bazargan-mark/);
console.log('bazargan hub contract: PASS');
