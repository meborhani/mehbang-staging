const fs = require('node:fs');
const assert = require('node:assert/strict');

const css = fs.readFileSync('games/bazargan/styles.css', 'utf8');
const app = fs.readFileSync('games/bazargan/app.js', 'utf8');

assert.match(css, /\[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
assert.match(app, /\$\('#game'\)\.style\.display\s*=\s*'block'/);
assert.doesNotMatch(app, /\$\('#setup'\)\.style\.display\s*=\s*'none'/);
assert.match(app, /\$\('#game'\)\.scrollIntoView\(/);
console.log('bazargan UI screen-toggle contract: PASS');
