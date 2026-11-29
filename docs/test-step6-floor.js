
// Floor logic simulation
function clampStep(step, floor) {
  step = Math.max(1, Math.min(7, step|0));
  floor = floor|0;
  if (floor >= 6 && step < 6 && step !== 7) step = 6;
  if (step === 6) floor = 6;
  return { step: step, floor: floor };
}
function assert(c,m){ if(!c){ console.error('FAIL',m); process.exit(1);} console.log('OK',m); }

assert(clampStep(4, 0).step === 4, 'before floor can go 4');
var a = clampStep(6, 0); assert(a.step===6 && a.floor===6, 'enter 6 sets floor');
assert(clampStep(4, 6).step === 6, 'cannot regress to 4');
assert(clampStep(3, 6).step === 6, 'cannot regress to 3');
assert(clampStep(7, 6).step === 7, 'can go to post-email 7');
assert(clampStep(5, 6).step === 6, 'cannot go to 5');

// Error routing must not call setStep(3|4|5)
var regressions = [];
function fakeSetStep(n){ if(n===3||n===4||n===5) regressions.push(n); }
function stay(field, msg){ fakeSetStep(6); }
// simulate classified handlers
function onEmailExists(){ stay('signup-email', 'exists'); }
function onWeak(){ stay('signup-password', 'weak'); }
onEmailExists(); onWeak();
assert(regressions.length===0, 'no regression steps on error');

console.log('ALL_SIM_OK');
