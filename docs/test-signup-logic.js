
// Testes unitários leves (sem browser)
function clampStep(step, maxWizard) {
  maxWizard = maxWizard || 6;
  return Math.max(1, Math.min(7, step | 0));
}
function isDupIdentity(user) {
  return !!(user && Array.isArray(user.identities) && user.identities.length === 0);
}
let fails = 0;
function assert(cond, msg) { if (!cond) { console.error('FAIL', msg); fails++; } else console.log('OK', msg); }

assert(clampStep(7) === 7, 'step 7 allowed');
assert(clampStep(6) === 6, 'step 6 ok');
assert(clampStep(0) === 1, 'step min 1');
assert(clampStep(99) === 7, 'step max 7');
assert(isDupIdentity({ identities: [] }) === true, 'empty identities = email exists');
assert(isDupIdentity({ identities: [{ id: '1' }] }) === false, 'has identity');
assert(isDupIdentity(null) === false, 'null user');
if (fails) process.exit(1);
console.log('ALL TESTS PASSED');
