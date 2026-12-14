// Run with node test/profile-card.test.js. No browser or account required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '..', 'NodeBB-Unified.user.js'), 'utf8');
const body = script.split('/* SOURCE_START: זמן חיבור אחרון בפרופיל.txt */')[1].split('/* SOURCE_END:')[0];
let capture;
let activeAnchor;
let menuOpen = false;
const anchor = {};
const card = { id: 'popover1', querySelector: () => true, isConnected: false };
const document = {
    documentElement: {},
    getElementById: () => null,
    querySelectorAll: selector => selector === '.popover.show[id]' && card.isConnected ? [card] : [],
    querySelector: selector => selector.includes('aria-describedby') ? anchor : menuOpen,
};

// The forum remembers the anchor separately from the Bootstrap popover.
function hover() {
    if (activeAnchor === anchor) return;
    activeAnchor = anchor;
    card.isConnected = true;
}
function jQuery(element) {
    assert.equal(element, document.documentElement);
    return { triggerHandler(name) {
        assert.equal(name, 'click.card');
        activeAnchor = null;
        card.isConnected = false;
    } };
}
jQuery.fn = { triggerHandler: jQuery(document.documentElement).triggerHandler };
const window = {
    jQuery,
    addEventListener(type, listener, useCapture) {
        if (type === 'keydown' && useCapture) capture = listener;
    },
};
vm.runInNewContext(body, {
    window, document, location: { pathname: '/topic/1' }, CSS: { escape: id => id },
    GM_getValue: (_, fallback) => fallback, MutationObserver: class { observe() {} },
});

// A closed Bootstrap dropdown can intercept Escape at document capture.
assert.equal(typeof capture, 'function', 'Escape must reach the card before document capture');
const escape = { key: 'Escape', target: { closest: () => false } };
hover();
menuOpen = true;
capture(escape);
menuOpen = false;
capture({ ...escape, target: { closest: () => true } });
capture({ ...escape, isComposing: true });
capture({ ...escape, defaultPrevented: true });
assert.equal(card.isConnected, true);
capture(escape);
assert.equal(card.isConnected, false);
hover();
assert.equal(card.isConnected, true, 'The same avatar must open again without an outside click');
console.log('Profile card Escape and re-hover passed');
