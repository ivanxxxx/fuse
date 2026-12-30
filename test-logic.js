// Fuse logic test harness — stubs DOM, runs pure game logic.
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const src = html.match(/<script>([\s\S]*?)<\/script>/)[1];

// ---- stubs ----
const noop = () => {};
const ctxStub = new Proxy({}, {
  get: (t, p) => {
    if (p === "createLinearGradient" || p === "createRadialGradient") return () => ({ addColorStop: noop });
    if (p === "measureText") return () => ({ width: 10 });
    return typeof p === "string" ? noop : undefined;
  },
  set: () => true
});
function stubEl() {
  return {
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    style: {}, dataset: {},
    addEventListener: noop, appendChild: noop, setAttribute: noop,
    textContent: "", innerHTML: "", title: "",
    clientWidth: 400, clientHeight: 400,
    getContext: () => ctxStub
  };
}
const els = {};
global.document = {
  getElementById: (id) => (els[id] = els[id] || stubEl()),
  createElement: stubEl,
  querySelector: stubEl,
  addEventListener: noop
};
global.window = {
  innerWidth: 400, innerHeight: 800, devicePixelRatio: 2,
  addEventListener: noop,
  AudioContext: null, webkitAudioContext: null
};
global.navigator = { vibrate: null };
global.localStorage = { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = noop;
global.location = { href: "https://example.com/fuse/", protocol: "https:" };
global.clearTimeout = noop; global.setTimeout = (fn) => 0;

// ---- run game script + tests in same scope ----
const tests = `
;(function runTests(){
  let pass = 0, fail = 0;
  const ok = (cond, name) => { if (cond) { pass++; console.log("  PASS:", name); } else { fail++; console.log("  FAIL:", name); } };

  // 1. Daily seed determinism: same date -> identical starting board
  function freshBoard(seed){
    initSeed(seed);
    G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
    G.tileId = 0;
    const a = spawnTile(), b = spawnTile();
    return JSON.stringify([[a.r,a.c,a.value],[b.r,b.c,b.value]]);
  }
  const seedA = hashStr("fuse-2026-12-31");
  const b1 = freshBoard(seedA), b2 = freshBoard(seedA);
  ok(b1 === b2, "daily seed produces identical starting board");
  const seedB = hashStr("fuse-2026-12-30");
  ok(freshBoard(seedB) !== b1, "different date -> different board");

  // 2. Basic merge: [2,2,_,_] left -> [4,_,_,_] + spawn
  G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  G.grid[0][0] = {id:1,value:2,r:0,c:0};
  G.grid[0][1] = {id:2,value:2,r:0,c:1};
  G.score = 0;
  initSeed(12345); G.spawnCount = 0; G.posRng = mulberry32(999);
  let res = doMove("left");
  ok(res.moved === true, "merge move registers as moved");
  ok(G.grid[0][0] && G.grid[0][0].value === 4, "two 2s merge into 4");
  ok(G.score === 4, "score increases by merged value");

  // 3. Only one merge per pair per move: [2,2,2,_] left -> [4,2,_,_]
  G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  G.grid[0][0] = {id:1,value:2,r:0,c:0};
  G.grid[0][1] = {id:2,value:2,r:0,c:1};
  G.grid[0][2] = {id:3,value:2,r:0,c:2};
  G.score = 0;
  initSeed(12345); G.spawnCount = 0; G.posRng = mulberry32(999);
  doMove("left");
  ok(G.grid[0][0].value === 4 && G.grid[0][1].value === 2 && G.grid[0][2] === null,
     "triple 2s left-merge yields [4,2] not [4,4]");

  // 4. Slide without merge: [_,2,_,_] left -> [2,_,_,_]
  G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  G.grid[0][1] = {id:1,value:2,r:0,c:1};
  G.score = 0;
  initSeed(12345); G.spawnCount = 0; G.posRng = mulberry32(999);
  res = doMove("left");
  ok(res.moved && G.grid[0][0].value === 2 && G.grid[0][1] === null, "tile slides left when path clear");

  // 5. No-op move: single tile already at edge, no merge possible
  G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  G.grid[0][0] = {id:1,value:2,r:0,c:0};
  G.score = 0;
  initSeed(12345); G.spawnCount = 0; G.posRng = mulberry32(999);
  res = doMove("left");
  ok(res.moved === false && G.score === 0, "move with no possible change is a no-op");

  // 6. canMove: full board no merges -> false; with adjacent equal -> true
  G.grid = [
    [{id:1,value:2,r:0,c:0},{id:2,value:4,r:0,c:1},{id:3,value:2,r:0,c:2},{id:4,value:4,r:0,c:3}],
    [{id:5,value:4,r:1,c:0},{id:6,value:2,r:1,c:1},{id:7,value:4,r:1,c:2},{id:8,value:2,r:1,c:3}],
    [{id:9,value:2,r:2,c:0},{id:10,value:4,r:2,c:1},{id:11,value:2,r:2,c:2},{id:12,value:4,r:2,c:3}],
    [{id:13,value:4,r:3,c:0},{id:14,value:2,r:3,c:1},{id:15,value:4,r:3,c:2},{id:16,value:2,r:3,c:3}]
  ];
  ok(canMove() === false, "full board with no adjacent equals -> game over");
  G.grid[0][1].value = 2; // now (0,0)=2 and (0,1)=2 adjacent
  ok(canMove() === true, "full board with an adjacent equal pair -> still movable");

  // 7. highestTile
  ok(highestTile() === 4, "highestTile scans the grid");

  // 8. gridToEmoji shape: 4 lines, 4 chars each
  const g = gridToEmoji();
  const lines = g.split("\\n");
  ok(lines.length === 4 && lines.every(l => [...l].length === 4), "gridToEmoji returns 4x4 emoji grid");

  // 9. spawn values follow the seeded sequence (2 or 4 only)
  initSeed(hashStr("fuse-test"));
  G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
  let allValid = true;
  for (let i=0;i<50;i++){
    G.grid = Array.from({length:SIZE},()=>Array(SIZE).fill(null));
    const t = spawnTile();
    if (t.value !== 2 && t.value !== 4) allValid = false;
  }
  ok(allValid, "spawned tiles are always 2 or 4");

  console.log("\\nRESULT:", pass, "passed,", fail, "failed");
  if (fail > 0) process.exitCode = 1;
})();
`;

try {
  eval(src + tests);
} catch (e) {
  console.error("HARNESS ERROR:", e.message);
  console.error(e.stack);
  process.exit(1);
}