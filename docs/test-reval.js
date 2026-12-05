
var BP_AUTH_HERO_SIGNUP = {1:{title:'a'},2:{title:'b'},3:{title:'c'},4:{title:'d'},5:{title:'e'},6:{title:'f'},7:{title:'g'}};
function stepHero(step) {
  step = Math.max(1, Math.min(7, step|0));
  return BP_AUTH_HERO_SIGNUP[step];
}
function nextStep(cur) { return Math.max(1, Math.min(7, (cur|0)+1)); }
var f=0; function assert(c,m){ if(!c){console.error('FAIL',m);f++;} else console.log('OK',m); }
assert(stepHero(1).title==='a' && stepHero(2).title==='b', 'hero packs differ by step');
assert(nextStep(1)===2 && nextStep(6)===7, 'next advances');
assert(nextStep(7)===7, 'clamp at 7');
// specificity note: ID rule beats class - fixed in CSS append
if(f) process.exit(1);
console.log('ALL_OK');
