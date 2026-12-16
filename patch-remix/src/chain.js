// A hook that several may listen on (DESIGN hyperion-summon §3.3): `chain(obj, name, fn)` keeps whatever `obj[name]`
// was and calls it first, then `fn`, with the same arguments; what the first said is what is said, unless it said
// nothing. Says how to take `fn` off again (the hook is then as it was, if nothing was chained on after it).
export function chain(obj, name, fn) {
  if (!obj) return () => {};
  const was = obj[name];
  const both = function (...a) { const r = typeof was === 'function' ? was.apply(this, a) : undefined; const s = fn.apply(this, a); return r === undefined ? s : r; };
  obj[name] = both;
  return () => { if (obj[name] === both) obj[name] = was; };
}
