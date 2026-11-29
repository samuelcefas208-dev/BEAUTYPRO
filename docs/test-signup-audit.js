
function clampStep(step) { return Math.max(1, Math.min(7, step | 0)); }
function isDupIdentity(user) {
  return !!(user && Array.isArray(user.identities) && user.identities.length === 0);
}
function resolveSignupStartStep(lockStep, draftStep) {
  if (lockStep === 7) return 7;
  if (draftStep >= 1 && draftStep <= 6) return draftStep | 0;
  return 1;
}
let f = 0;
function assert(c, m) { if (!c) { console.error('FAIL', m); f++; } else console.log('OK', m); }
assert(clampStep(7) === 7, 'clamp 7');
assert(resolveSignupStartStep(7, 3) === 7, 'lock step beats draft');
assert(resolveSignupStartStep(null, 4) === 4, 'draft when no lock');
assert(isDupIdentity({ identities: [] }) === true, 'dup email');
assert(isDupIdentity({ identities: [{ id: 'x' }] }) === false, 'new user');
if (f) process.exit(1);
console.log('ALL_OK');
