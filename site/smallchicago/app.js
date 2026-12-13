// Small Chicago: an illustrated diorama of the city with L trains running on CTA-like headways.
// Coordinates are Chicago street addresses (State/Madison = 0,0; 800 = one mile).
// One world unit = 100 address units (about 201 m). World X = east, world -Z = north.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';

{
const MOBILE = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
const E = 1.7;                       // vertical exaggeration
const M2W = E / 201;                 // metres -> world height
const W = (ax, ay) => [ax / 100, -ay / 100];
const rnd = (() => { let a = 1871; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const pick = a => a[Math.floor(rnd() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- geography (address grid) ----------
const SHORE = [[-1400,13100],[-1250,12400],[-900,11500],[-500,10300],[-650,9400],[-900,8400],[-1100,7700],[-1050,7000],[-950,6400],[-900,5800],[-800,5200],[-650,4800],[-500,4500],[-300,4350],[-480,4200],[-550,3900],[-450,3400],[-300,2900],[-150,2400],[0,1900],[150,1500],[300,1100],[430,800],[480,600],[550,300],[640,0],[700,-400],[900,-800],[1100,-1000],[1500,-1200],[1100,-1350],[900,-1500],[800,-2000],[700,-2600],[700,-3100],[900,-3600],[1100,-4200],[1500,-4700],[1800,-5100],[1700,-5600],[2000,-6000],[2300,-6600],[2500,-7100],[2800,-7600],[3000,-8000],[3200,-8700],[3500,-9400],[3800,-10000],[4200,-10900]];
const LAND = { x0: -13600, y0: -10900, y1: 13100 };
function shoreX(y) {
  if (y >= SHORE[0][1]) return SHORE[0][0];
  for (let i = 0; i < SHORE.length - 1; i++) {
    const [x1, y1] = SHORE[i], [x2, y2] = SHORE[i + 1];
    if (y <= y1 && y >= y2) return x1 + (x2 - x1) * (y1 - y) / (y1 - y2);
  }
  return SHORE[SHORE.length - 1][0];
}
const onLand = (x, y, m = 0) => y > LAND.y0 + m && y < LAND.y1 - m && x > LAND.x0 + m && x < shoreX(y) - m;

const RIVER = {
  main: [[650,330],[300,345],[0,340],[-300,330],[-360,330]],
  north: [[-360,330],[-450,600],[-550,800],[-700,920],[-900,1100],[-1150,1350],[-1250,1600],[-1500,1900],[-1900,2400],[-2300,2900],[-2600,3200],[-2900,3700],[-3100,4200],[-3300,4800],[-3600,5200],[-4400,5800],[-5200,6600]],
  south: [[-360,330],[-400,0],[-400,-800],[-450,-1300],[-600,-1700],[-800,-2200],[-1200,-2500],[-1600,-2700],[-2200,-3000],[-2900,-3300],[-3600,-3700],[-5000,-4300],[-6600,-5000],[-8000,-5600]]
};
const XWAYS = {
  kennedy: [[-650,-500],[-650,400],[-700,900],[-1300,1100],[-1700,1300],[-2100,1700],[-2500,2200],[-3000,2600],[-3400,3000],[-3450,3500],[-4000,3950],[-4700,4350],[-5500,4850],[-6200,5200],[-7400,5580],[-8670,5600],[-9530,5580],[-10600,5350]],
  ryan: [[-650,-500],[-650,-1200],[-500,-1700],[-260,-2000],[-260,-10800]],
  ike: [[-650,-500],[-13500,-560]],
  stevenson: [[-300,-2300],[-1200,-2900],[-2400,-3200],[-3600,-3700],[-5000,-4300],[-6500,-4800],[-8500,-5500]],
  edens: [[-4700,4350],[-5300,6000],[-6200,7600],[-6900,9400],[-7600,11500],[-8000,13100]],
  lsd: SHORE.filter(p => p[1] < 5700 && p[1] > -6800 && !(p[1] < -1000 && p[1] > -1400)).map(p => [p[0] - 130, p[1]])
};
const SHOREPARKS = [{ y0: -1250, y1: 250, x: 110 }, { y0: 1500, y1: 5700, w: 300 }, { y0: -5500, y1: -1300, w: 170 }, { y0: -6700, y1: -5600, x: 1500 }, { y0: 5700, y1: 12500, w: 90 }];
const RECTPARKS = [[450,800,-6000,-5100],[800,1600,-6000,-5880],[-3200,-2800,1000,1600],[-3700,-3300,-100,400],[-3000,-2700,-1600,-1200],[-3200,-2800,-7100,-6700],[-5800,-5300,-400,50],[-1620,-1500,0,110],[-1000,-850,5400,5800],[-2100,-1900,-6800,-6500],[-4600,-4300,-4600,-4300]];
const AIRPORTS = [[-12900, -10000, 4300, 6300], [-5800, -5000, -6300, -5300]];
function inPark(x, y) {
  for (const p of SHOREPARKS) if (y > p.y0 && y < p.y1) { const sx = shoreX(y); if (x > (p.x !== undefined ? p.x : sx - p.w)) return true; }
  for (const [a, b, c, d] of RECTPARKS) if (x > a && x < b && y > c && y < d) return true;
  return false;
}
const inAirport = (x, y) => AIRPORTS.some(([a, b, c, d]) => x > a && x < b && y > c && y < d);

// ---------- L routes ----------
const LINES = {
  red: { name: 'Red', color: '#c60c30' }, blue: { name: 'Blue', color: '#00a1de' }, brown: { name: 'Brown', color: '#62361b' },
  green: { name: 'Green', color: '#009b3a' }, orange: { name: 'Orange', color: '#f9461c' }, pink: { name: 'Pink', color: '#e27ea6' },
  purple: { name: 'Purple', color: '#522398' }, yellow: { name: 'Yellow', color: '#f9e300' }
};
const LOOP_CW = [[-100,200,'Clark/Lake'],[0,200,'State/Lake'],[50,200],[50,100,'Washington/Wabash'],[50,-200,'Adams/Wabash'],[50,-400],[0,-400,'Harold Washington Library'],[-150,-400,'LaSalle/Van Buren'],[-200,-400],[-200,-250,'Quincy'],[-200,100,'Washington/Wells'],[-200,200]];
const LOOP_CCW_FROM_SE = [[0,-400,'Harold Washington Library'],[-150,-400,'LaSalle/Van Buren'],[-200,-400],[-200,-250,'Quincy'],[-200,100,'Washington/Wells'],[-200,200],[-100,200,'Clark/Lake'],[0,200,'State/Lake'],[50,200],[50,100,'Washington/Wabash'],[50,-200,'Adams/Wabash'],[50,-400]];
const RED = [[-1650,7600,'Howard','e'],[-1500,7400,'Jarvis'],[-1400,7000,'Morse'],[-1250,6700],[-1200,6550,'Loyola'],[-1150,6200,'Granville'],[-1150,5900,'Thorndale'],[-1150,5600,'Bryn Mawr'],[-1150,5300,'Berwyn'],[-1150,5000,'Argyle'],[-1150,4800,'Lawrence'],[-1100,4620,'Wilson'],[-1050,4200],[-1000,3940,'Sheridan'],[-950,3700],[-950,3600,'Addison'],[-1000,3400],[-1000,3200,'Belmont'],[-1000,3000],[-1000,2800,'Diversey'],[-1000,2400,'Fullerton'],[-1000,2150,0,'s'],[-800,1600,'North/Clybourn'],[-400,1350],[-100,1200,'Clark/Division'],[0,1100],[0,800,'Chicago'],[0,500,'Grand'],[0,200,'Lake'],[0,-100,'Monroe'],[0,-300,'Jackson'],[0,-600,'Harrison'],[0,-1200,'Roosevelt'],[-100,-1550,0,'e'],[-200,-1900,0,'g'],[-200,-2200,'Cermak-Chinatown'],[-200,-3500,'Sox-35th'],[-200,-4700,'47th'],[-200,-5500,'Garfield'],[-200,-6300,'63rd'],[-200,-6900,'69th'],[-200,-7900,'79th'],[-200,-8700,'87th'],[-200,-9500,'95th/Dan Ryan']];
const BROWN = [[-3400,4800,'Kimball','g'],[-3200,4800,'Kedzie'],[-3000,4800,0,'e'],[-2900,4800,'Francisco'],[-2600,4800,'Rockwell'],[-2400,4800,'Western'],[-2100,4750],[-2000,4700,'Damen'],[-1800,4500],[-1800,4400,'Montrose'],[-1800,4000,'Irving Park'],[-1800,3600,'Addison'],[-1750,3450],[-1700,3400,'Paulina'],[-1400,3400,'Southport'],[-1250,3350],[-1000,3200,'Belmont'],[-1000,3000,'Wellington'],[-1000,2800,'Diversey'],[-1000,2400,'Fullerton'],[-1000,2000,'Armitage'],[-950,1800],[-600,1600],[-400,1600,'Sedgwick'],[-300,1400],[-300,800,'Chicago'],[-300,430,'Merchandise Mart'],[-200,340],[-200,200]];
const BLUE = [[-11300,5250,"O'Hare",'g'],[-10600,5400],[-9530,5580,'Rosemont'],[-8670,5600,'Cumberland'],[-7400,5580,'Harlem'],[-6200,5200],[-5500,4860,'Jefferson Park'],[-4750,4400,'Montrose'],[-4100,3950,'Irving Park'],[-3500,3600,'Addison'],[-3400,3200,'Belmont'],[-3300,2850,0,'s'],[-3200,2600,'Logan Square'],[-3000,2500,0,'e'],[-2800,2400,'California'],[-2400,2200,'Western'],[-2000,1600,'Damen'],[-1800,1400,0,'s'],[-1600,1200,'Division'],[-1200,800,'Chicago'],[-800,500,'Grand'],[-500,300],[-100,200,'Clark/Lake'],[-50,100,'Washington'],[-50,-100,'Monroe'],[-50,-300,'Jackson'],[-100,-450],[-150,-500,'LaSalle'],[-550,-500,'Clinton'],[-700,-500,0,'g'],[-800,-500,'UIC-Halsted'],[-1200,-500,'Racine'],[-1900,-500,'Illinois Medical District'],[-2400,-500,'Western'],[-3200,-500,'Kedzie-Homan'],[-4000,-500,'Pulaski'],[-4800,-500,'Cicero'],[-6000,-500,'Austin'],[-6800,-500,'Oak Park'],[-7200,-500,'Harlem'],[-7700,-500,'Forest Park']];
const GREEN_TRUNK = [[-7200,200,'Harlem/Lake','e'],[-6800,200,'Oak Park'],[-6400,200,'Ridgeland'],[-6000,200,'Austin'],[-5600,200,'Central'],[-5200,200,'Laramie'],[-4800,200,'Cicero'],[-4000,200,'Pulaski'],[-3600,200,'Conservatory'],[-3200,200,'Kedzie'],[-2800,200,'California'],[-2000,200,'Damen'],[-1600,200,'Ashland'],[-1000,200,'Morgan'],[-540,200,'Clinton'],[-200,200],[-100,200,'Clark/Lake'],[0,200,'State/Lake'],[50,200],[50,100,'Washington/Wabash'],[50,-200,'Adams/Wabash'],[50,-400],[50,-1200,'Roosevelt'],[50,-2200,'Cermak-McCormick Place'],[0,-2600],[0,-3500,'35th-Bronzeville-IIT'],[100,-3900],[200,-4000,'Indiana'],[300,-4300,'43rd'],[300,-4700,'47th'],[300,-5100,'51st'],[300,-5500,'Garfield'],[300,-5900]];
const GREEN_A = [[200,-6300],[-800,-6300,'Halsted'],[-1600,-6300,'Ashland/63rd']];
const GREEN_B = [[400,-6300,'King Drive'],[800,-6300,'Cottage Grove']];
const ORANGE = [[-4900,-5900,'Midway','e'],[-4300,-5400],[-4000,-5100,'Pulaski'],[-3200,-4600,'Kedzie'],[-2400,-4000,'Western'],[-2200,-3500,'35th/Archer'],[-1600,-3100,'Ashland'],[-800,-2500,'Halsted'],[-300,-1900],[0,-1500],[50,-1200,'Roosevelt'],[50,-400]];
const PINK = [[-5400,-2200,'54th/Cermak','e'],[-4800,-2200,'Cicero'],[-4400,-2200,'Kostner'],[-4000,-2200,'Pulaski'],[-3600,-2200,'Central Park'],[-3200,-2200,'Kedzie'],[-2800,-2200,'California'],[-2400,-2200,'Western'],[-2100,-2100],[-2000,-2000,'Damen'],[-1800,-1850],[-1700,-1800,'18th'],[-1700,-800,'Polk'],[-1700,0],[-1650,200],[-1600,200,'Ashland'],[-1000,200,'Morgan'],[-540,200,'Clinton'],[-200,200]];
const PURPLE_N = [[-1500,12400,'Linden','e'],[-1350,11500],[-1300,11000,'Central'],[-1200,10600,'Noyes'],[-1100,10000,'Foster'],[-1100,9600,'Davis'],[-1100,9000,'Dempster'],[-1100,8400,'Main'],[-1200,7900],[-1300,7800,'South Blvd'],[-1650,7600,'Howard']];
const YELLOW = [[-1650,7600,'Howard','e'],[-2000,7650],[-2600,7650],[-3300,8000],[-4200,8600],[-4700,9300,'Oakton-Skokie'],[-5000,9800],[-5100,10000,'Dempster-Skokie']];
const iBel = RED.findIndex(p => p[2] === 'Belmont'), bBel = BROWN.findIndex(p => p[2] === 'Belmont');
const PURPLE_X = PURPLE_N.concat(RED.slice(1, iBel + 1).map(p => [p[0], p[1], (p[2] === 'Wilson' || p[2] === 'Belmont') ? p[2] : 0])).concat(BROWN.slice(bBel + 1));

// headways in minutes: [peak, base, late]; service hours [start, end] (end may pass midnight)
const ROUTES = [
  { id: 'red', line: 'red', main: RED, off: 0, hw: [5, 8, 12, 15], hours: null },
  { id: 'blue', line: 'blue', main: BLUE, off: 0, hw: [6, 8, 12, 15], hours: null },
  { id: 'brown', line: 'brown', main: BROWN, loop: LOOP_CW, off: -0.09, hw: [5, 8, 12], hours: [4, 25.5], destOut: 'the Loop' },
  { id: 'greenA', line: 'green', main: GREEN_TRUNK.concat(GREEN_A), off: 0, hw: [16, 20, 24], hours: [4, 25] },
  { id: 'greenB', line: 'green', main: GREEN_TRUNK.concat(GREEN_B), off: 0, hw: [16, 20, 24], hours: [4, 25] },
  { id: 'orange', line: 'orange', main: ORANGE, loop: LOOP_CCW_FROM_SE, off: -0.18, hw: [7, 9, 12], hours: [4, 25.5], destOut: 'the Loop' },
  { id: 'pink', line: 'pink', main: PINK, loop: LOOP_CW, off: 0.18, hw: [8, 10, 15], hours: [4, 25] },
  { id: 'purple', line: 'purple', main: PURPLE_N, off: 0.09, hw: [8, 12, 15], hours: [4.5, 25] },
  { id: 'purpleX', line: 'purple', main: PURPLE_X, loop: LOOP_CW, off: 0.09, hw: [8, 0, 0], hours: [6, 19], rushOnly: true, destOut: 'the Loop' },
  { id: 'yellow', line: 'yellow', main: YELLOW, off: 0, hw: [10, 15, 15], hours: [5, 23] }
];

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const VIEW_H = 10;
const camera = new THREE.OrthographicCamera(-VIEW_H, VIEW_H, VIEW_H, -VIEW_H, -800, 1600);
const hemi = new THREE.HemisphereLight('#dfefff', '#bfae8f', 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

const NOISE = 'float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n';
const night = { value: 0 }, uTime = { value: 0 }, uSnow = { value: 0 };
function windowMat(color, instanced) {
  const merged = instanced === 'merged'; if (merged) instanced = false;
  const m = new THREE.MeshLambertMaterial({ color, vertexColors: merged });
  m.userData.lm = !instanced && !merged;
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = night; sh.uniforms.uSnow = uSnow;
    const im = instanced ? ' * instanceMatrix' : '';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWN; varying vec2 vSeed; varying vec3 vLoc; varying vec3 vScl; varying vec4 vE;' + (merged ? '\nattribute vec4 aE; attribute vec2 aSeed;' : ''))
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nvWN = normalize(mat3(modelMatrix${im}) * objectNormal);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec4 wpI = modelMatrix${im} * vec4(transformed,1.0); vWPos = wpI.xyz; vSeed = (modelMatrix${im} * vec4(0.,0.,0.,1.)).xz;` + (merged ? '\nvE = aE; vSeed = aSeed; vLoc = vec3(0.0); vScl = vec3(1.0);' : '\nvE = vec4(-1.0);') + (instanced ? '\nvLoc = position; vScl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));' : '\nvLoc = vec3(0.0); vScl = vec3(1.0);'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight; uniform float uSnow; varying vec3 vWPos; varying vec3 vWN; varying vec2 vSeed; varying vec3 vLoc; varying vec3 vScl; varying vec4 vE;\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float wall = 1.0 - step(0.5, abs(vWN.y));
        vec2 wp = vec2((abs(vWN.x) > 0.5 ? vWPos.z : vWPos.x) / 0.045, (vWPos.y - 0.012) / 0.05);
        vec2 fw = fwidth(wp) + 1e-4; vec2 fc = fract(wp);
        float wx = smoothstep(0.2 - fw.x, 0.2 + fw.x, fc.x) - smoothstep(0.72 - fw.x, 0.72 + fw.x, fc.x);
        float wy = smoothstep(0.28 - fw.y, 0.28 + fw.y, fc.y) - smoothstep(0.78 - fw.y, 0.78 + fw.y, fc.y);
        float detail = 1.0 - clamp(max(fw.x, fw.y) * 2.0 - 0.6, 0.0, 1.0);
        float wnd = wx * wy * wall * step(0.012, vWPos.y);
        float lit = step(0.62, h21(floor(wp) + floor(vSeed * 37.0)));
        float glow = mix(0.28, wnd * lit, detail) * wall;
        diffuseColor.rgb *= 1.0 - 0.16 * wnd * detail * (1.0 - uNight);
        // painted finish: soft shade at the foot of walls, lighter warm roofs
        diffuseColor.rgb *= mix(0.74, 1.0, smoothstep(0.0, 0.16, vWPos.y)) * (0.96 + 0.08 * h21(floor(vSeed * 11.0)));
        float roof = step(0.5, vWN.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.07, 1.05, 1.0) + 0.03, roof);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.96, 0.98), roof * uSnow);
        ${instanced ? `// ink outline along box edges, about one pixel wide
        vec3 dl = (0.5 - abs(vLoc - vec3(0.0, 0.5, 0.0))) * vScl;
        float ed = roof > 0.5 ? min(dl.x, dl.z) : (abs(vWN.x) > 0.5 ? min(dl.z, dl.y) : min(dl.x, dl.y));
        float ink = 1.0 - smoothstep(fwidth(ed) * 0.6, fwidth(ed) * 1.9, ed);
        float inkFade = 1.0 - smoothstep(0.006, 0.03, fwidth(ed));
        diffuseColor.rgb *= 1.0 - 0.55 * ink * inkFade;` : ''}
        if (vE.y > 0.0) {
          float ed = min(min(vE.x, vE.y - vE.x), min(vE.z, vE.w - vE.z));
          float ink = 1.0 - smoothstep(fwidth(ed) * 0.6, fwidth(ed) * 1.9, ed);
          diffuseColor.rgb *= 1.0 - 0.55 * ink * (1.0 - smoothstep(0.006, 0.03, fwidth(ed)));
        }`)
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(1.0, 0.74, 0.42) * glow * uNight * 1.25;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'win3' + (merged ? 'M' : instanced ? 'I' : 'N');
  return m;
}

// ---------- season ----------
const chiNow = () => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); const g = t => +f.find(p => p.type === t).value; return { m: g('month'), d: g('day'), y: g('year') }; };
const MONTH = chiNow().m;
const SEASON = [12, 1, 2].includes(MONTH) ? 'winter' : [3, 4].includes(MONTH) ? 'spring' : [5, 6, 7, 8].includes(MONTH) ? 'summer' : MONTH === 9 ? 'early-fall' : 'fall';
const TREE_COLORS = { winter: ['#8d7c68', '#9b8b77', '#7f705f', '#a39684'], spring: ['#9ccf7a', '#b7dd8e', '#f2c6d6', '#8cc46e'], summer: ['#5e9e4f', '#4f8f45', '#73b05c', '#68a653'], 'early-fall': ['#7aa84f', '#b8b04a', '#d9a440', '#6c9c4a'], fall: ['#e0913a', '#c9692c', '#d9b13b', '#a86a3a', '#8e8a4a', '#b5452c'] }[SEASON];
const PAL = {
  land: { winter: '#eeeeea', other: '#ece5d3' }, park: { winter: '#dfe6dc', spring: '#b9d79c', summer: '#a9cf88', 'early-fall': '#b6cd8e', fall: '#c3c896' },
};
const landDay = new THREE.Color(SEASON === 'winter' ? PAL.land.winter : PAL.land.other), landNight = new THREE.Color('#1c2233');
const parkDay = new THREE.Color(PAL.park[SEASON]), parkNight = new THREE.Color('#1b2a2a');
uSnow.value = [1, 2].includes(MONTH) ? 0.8 : 0;
const waterDay = new THREE.Color('#58a7d8'), waterNight = new THREE.Color('#0d1b31'), waterGold = new THREE.Color('#e7a86f');

// ---------- helpers for paths ----------
function offsetPoly(pts, o) {
  if (!o) return pts.map(p => ({ ...p }));
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let n1x = 0, n1z = 0, n2x = 0, n2z = 0;
    if (i > 0) { const dx = p.x - a.x, dz = p.z - a.z, l = Math.hypot(dx, dz) || 1; n1x = -dz / l; n1z = dx / l; }
    if (i < pts.length - 1) { const dx = b.x - p.x, dz = b.z - p.z, l = Math.hypot(dx, dz) || 1; n2x = -dz / l; n2z = dx / l; }
    if (i === 0) { n1x = n2x; n1z = n2z; } if (i === pts.length - 1) { n2x = n1x; n2z = n1z; }
    let nx = n1x + n2x, nz = n1z + n2z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const k = clamp(1 / Math.max(0.35, nx * n1x + nz * n1z), 1, 2.5);
    return { ...p, x: p.x + nx * o * k, z: p.z + nz * o * k };
  });
}
class Path {
  constructor(pts) {
    this.p = pts; this.c = [0];
    for (let i = 1; i < pts.length; i++) this.c.push(this.c[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    this.L = this.c[this.c.length - 1];
  }
  at(s, out) {
    s = ((s % this.L) + this.L) % this.L;
    let lo = 0, hi = this.c.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.c[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi], seg = this.c[hi] - this.c[lo] || 1e-6, t = (s - this.c[lo]) / seg;
    out.x = a.x + (b.x - a.x) * t; out.z = a.z + (b.z - a.z) * t; out.y = a.h + (b.h - a.h) * t;
    out.dx = (b.x - a.x) / seg; out.dz = (b.z - a.z) / seg; out.sub = a.sub && b.sub || (a.sub && t < 0.6) || (b.sub && t > 0.4);
    return out;
  }
}
const H = { e: 0.13, g: 0.03, s: 0.018 };
function toPts(arr, typeStart = 'e') {
  let t = typeStart;
  return arr.map(p => { if (p[3]) t = p[3]; const [x, z] = W(p[0], p[1]); return { x, z, h: H[t], sub: t === 's', name: p[2] || null, t }; });
}
function polyGeom(pts, width, y, closed = false) { // flat ribbon
  const pos = [], idx = [];
  const op = offsetPoly(pts, width / 2), on = offsetPoly(pts, -width / 2);
  for (let i = 0; i < pts.length; i++) {
    const yy = typeof y === 'function' ? y(pts[i]) : y;
    pos.push(op[i].x, yy, op[i].z, on[i].x, yy, on[i].z);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const ptsXZ = arr => arr.map(([x, y]) => { const [wx, wz] = W(x, y); return { x: wx, z: wz }; });

// segment index for proximity tests (address units)
function segIndex(lines, cell = 500) {
  const map = new Map();
  const key = (i, j) => i * 100000 + j;
  for (const l of lines) for (let i = 0; i < l.length - 1; i++) {
    const [x1, y1] = l[i], [x2, y2] = l[i + 1];
    for (let a = Math.floor(Math.min(x1, x2) / cell) - 1; a <= Math.floor(Math.max(x1, x2) / cell) + 1; a++)
      for (let b = Math.floor(Math.min(y1, y2) / cell) - 1; b <= Math.floor(Math.max(y1, y2) / cell) + 1; b++) {
        const k = key(a, b); if (!map.has(k)) map.set(k, []); map.get(k).push([x1, y1, x2, y2]);
      }
  }
  return (x, y) => {
    const s = map.get(key(Math.floor(x / cell), Math.floor(y / cell))); if (!s) return 1e9;
    let best = 1e9;
    for (const [x1, y1, x2, y2] of s) {
      const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = clamp(((x - x1) * dx + (y - y1) * dy) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
    }
    return best;
  };
}
const riverDist = segIndex(Object.values(RIVER));
const xwayDist = segIndex(Object.values(XWAYS));
const trackLines = [RED, BROWN, BLUE, GREEN_TRUNK, GREEN_A, GREEN_B, ORANGE, PINK, PURPLE_N, YELLOW, LOOP_CW].map(l => {
  // only above-ground parts keep buildings away
  let t = 'e'; const out = [];
  for (const p of l) { if (p[3]) t = p[3]; out.push([p[0], p[1], t]); }
  return out;
});
const trackDist = segIndex(trackLines.flatMap(l => { const segs = []; let cur = []; for (const p of l) { if (p[2] === 's') { if (cur.length > 1) segs.push(cur); cur = []; } else cur.push([p[0], p[1]]); } if (cur.length > 1) segs.push(cur); return segs; }));

// ---------- land, lake, river ----------
const world = new THREE.Group(); scene.add(world);
const landShape = new THREE.Shape();
landShape.moveTo(LAND.x0 / 100, LAND.y1 / 100);
for (const [x, y] of SHORE) landShape.lineTo(x / 100, y / 100);
landShape.lineTo(SHORE[SHORE.length - 1][0] / 100, LAND.y0 / 100);
landShape.lineTo(LAND.x0 / 100, LAND.y0 / 100);
const landMat = new THREE.MeshLambertMaterial({ color: landDay });
const wposVert = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'); };
landMat.onBeforeCompile = sh => {
  sh.uniforms.uNight = night; wposVert(sh);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uNight;\n' + NOISE)
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 a = vec2(vWPos.x, -vWPos.z) * 100.0;
      float px = max(fwidth(a.x), fwidth(a.y));
      float dx = abs(mod(a.x + 25.0, 50.0) - 25.0), dy = abs(mod(a.y + 50.0, 100.0) - 50.0);
      float dxa = abs(mod(a.x + 200.0, 400.0) - 200.0), dya = abs(mod(a.y + 200.0, 400.0) - 200.0);
      float side = max(1.0 - smoothstep(4.5 - px * 0.6, 4.5 + px * 0.6, dx), 1.0 - smoothstep(4.5 - px * 0.6, 4.5 + px * 0.6, dy));
      float art = max(1.0 - smoothstep(8.0 - px * 0.6, 8.0 + px * 0.6, dxa), 1.0 - smoothstep(8.0 - px * 0.6, 8.0 + px * 0.6, dya));
      float st = max(side, art);
      float det = 1.0 - smoothstep(3.0, 9.0, px);
      float mott = vn(a / 260.0) * 0.6 + vn(a / 61.0) * 0.4;
      vec3 lot = diffuseColor.rgb * (0.955 + 0.075 * mott);
      vec3 road = diffuseColor.rgb * vec3(0.8, 0.81, 0.84);
      diffuseColor.rgb = mix(mix(lot, road, 0.27), mix(lot, road, st), det);
      vec3 glowC = vec3(1.0, 0.68, 0.34) * uNight * mix(0.05, st * (0.35 + 0.65 * art), det);`)
    .replace('#include <opaque_fragment>', 'outgoingLight += glowC * 0.55;\n#include <opaque_fragment>');
};
landMat.customProgramCacheKey = () => 'land1';
const sideMat = new THREE.MeshLambertMaterial({ color: '#cdc6b6' });
const landGeo = new THREE.ExtrudeGeometry(landShape, { depth: 0.9, bevelEnabled: false });
landGeo.rotateX(-Math.PI / 2); landGeo.translate(0, -0.9, 0);
const land = new THREE.Mesh(landGeo, [landMat, sideMat]); land.receiveShadow = true; world.add(land);
const lakeMat = new THREE.MeshPhongMaterial({ color: waterDay, shininess: 70, specular: '#d8ecff' });
function waterize(m, k) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = night; sh.uniforms.uTime = uTime; wposVert(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; uniform float uNight; uniform float uTime;\n' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = vWPos.xz;
        float px = fwidth(q.x);
        float det = 1.0 - smoothstep(0.03, 0.12, px);
        float r = vn(q * 1.7 + vec2(uTime * 0.05, uTime * 0.03)) * 0.6 + vn(q * 4.3 - vec2(uTime * 0.08, -uTime * 0.05)) * 0.4;
        diffuseColor.rgb *= 0.93 + 0.13 * mix(0.5, r, det);
        float stroke = smoothstep(0.66, 0.74, vn(vec2(q.x * 1.3, q.y * 6.5) + vec2(uTime * 0.045, 0.0)));
        diffuseColor.rgb += stroke * det * mix(vec3(0.07, 0.08, 0.08), vec3(0.04, 0.035, 0.02), uNight);`);
  };
  m.customProgramCacheKey = () => 'water' + k;
}
waterize(lakeMat, 'L');
const lakeX0 = -16, lakeX1 = 260, lakeZ0 = -LAND.y1 / 100, lakeZ1 = -LAND.y0 / 100;
const lake = new THREE.Mesh(new THREE.BoxGeometry(lakeX1 - lakeX0, 0.75, lakeZ1 - lakeZ0), [new THREE.MeshLambertMaterial({ color: '#2e6c97' }), new THREE.MeshLambertMaterial({ color: '#2e6c97' }), lakeMat, lakeMat, new THREE.MeshLambertMaterial({ color: '#2e6c97' }), new THREE.MeshLambertMaterial({ color: '#2e6c97' })]);
lake.position.set((lakeX0 + lakeX1) / 2, -0.12 - 0.375, (lakeZ0 + lakeZ1) / 2); lake.receiveShadow = true; world.add(lake);
const riverMat = new THREE.MeshPhongMaterial({ color: '#4f9fc6', shininess: 50, specular: '#cfe6ff' });
waterize(riverMat, 'R');
const bankMat = new THREE.MeshLambertMaterial({ color: '#b9b2a3' });
for (const k in RIVER) world.add(new THREE.Mesh(polyGeom(ptsXZ(RIVER[k]), k === 'main' ? 0.6 : 0.52, 0.003), bankMat));
{ // lakeshore: shallows and a line of surf
  const sp = ptsXZ(SHORE);
  const shal = new THREE.Mesh(polyGeom(offsetPoly(sp, -0.45), 0.9, -0.117), new THREE.MeshBasicMaterial({ color: '#9fd8e6', transparent: true, opacity: 0.35, depthWrite: false }));
  const foamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
  const foam = new THREE.Mesh(polyGeom(offsetPoly(sp, -0.035), 0.05, -0.115), foamMat);
  world.add(shal, foam); window.__foam = foamMat;
}
for (const k in RIVER) { const m = new THREE.Mesh(polyGeom(ptsXZ(RIVER[k]), k === 'main' ? 0.5 : 0.42, 0.004), riverMat); m.receiveShadow = true; world.add(m); }
// parks as ground patches
const parkMat = new THREE.MeshLambertMaterial({ color: parkDay });
function addPatch(poly, mat, y = 0.002) {
  const s = new THREE.Shape(poly.map(([x, yy]) => new THREE.Vector2(x / 100, yy / 100)));
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); return m;
}
for (const p of SHOREPARKS) {
  const left = [], right = [];
  for (let y = p.y1; y >= p.y0; y -= 50) { const sx = shoreX(y); right.push([sx - 10, y]); left.push([p.x !== undefined ? p.x : sx - p.w, y]); }
  addPatch(right.concat(left.reverse()), parkMat);
}
for (const [a, b, c, d] of RECTPARKS) addPatch([[a, d], [b, d], [b, c], [a, c]], parkMat);
// airports
const apronMat = new THREE.MeshLambertMaterial({ color: '#d7d3c6' }), rwMat = new THREE.MeshLambertMaterial({ color: '#5d6370' });
for (const [a, b, c, d] of AIRPORTS) addPatch([[a, d], [b, d], [b, c], [a, c]], apronMat, 0.003);
const RUNWAYS = [[-12700, -10300, 5900], [-12600, -10600, 5600], [-12500, -10500, 4950], [-12700, -10400, 4650], [-12100, -10900, 4400]];
for (const [a, b, y] of RUNWAYS) addPatch([[a, y + 30], [b, y + 30], [b, y - 30], [a, y - 30]], rwMat, 0.006);
addPatch([[-5750, -5400], [-5650, -5400], [-5100, -6150], [-5200, -6200]], rwMat, 0.006);
addPatch([[-5750, -5800], [-5050, -5800], [-5050, -5860], [-5750, -5860]], rwMat, 0.006);

// streets: arterial grid lines + expressways
const streetMat = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 });
const sv = [];
for (let y = -10800; y <= 13000; y += 400) for (let x = LAND.x0 + 100; x < shoreX(y) - 40; x += 200) { const x2 = Math.min(x + 200, shoreX(y) - 40); if (inAirport(x + 100, y)) continue; sv.push(x / 100, 0.008, -y / 100, x2 / 100, 0.008, -y / 100); }
for (let x = LAND.x0 + 400; x < 4000; x += 400) for (let y = LAND.y0 + 100; y < LAND.y1 - 100; y += 200) { if (!onLand(x, y, 40) || !onLand(x, y + 200, 40) || inAirport(x, y + 100)) continue; sv.push(x / 100, 0.008, -y / 100, x / 100, 0.008, -(y + 200) / 100); }
const DIAG = [[[-150, 200], [-1000, 800], [-1700, 1250], [-2400, 1900], [-3100, 2600], [-4000, 3600], [-5400, 4900]], [[-100, 0], [-100, 1300], [-500, 1900], [-1100, 2800], [-1500, 4400], [-1700, 5600], [-1900, 6800]], [[-300, 1800], [-1000, 2400], [-1800, 3200], [-2400, 4000], [-2600, 4800], [-3400, 6000]], [[0, -1800], [-1300, -2700], [-2400, -3600], [-4000, -4800], [-5600, -5800]], [[-1500, 0], [-2400, -800], [-3300, -1500], [-4200, -2400]], [[-700, 1300], [-1600, 2200], [-2600, 3100], [-3600, 4100], [-4800, 5500]]];
for (const d of DIAG) for (let i = 0; i < d.length - 1; i++) sv.push(d[i][0] / 100, 0.008, -d[i][1] / 100, d[i + 1][0] / 100, 0.008, -d[i + 1][1] / 100);
const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
const streets = new THREE.LineSegments(sg, streetMat); world.add(streets);
const xwMat = new THREE.MeshLambertMaterial({ color: '#f5ead3' });
const xwPaths = {};
for (const k in XWAYS) { const pts = ptsXZ(XWAYS[k]); xwPaths[k] = new Path(pts.map(p => ({ ...p, h: 0.02 }))); const m = new THREE.Mesh(polyGeom(pts, k === 'lsd' ? 0.24 : 0.3, 0.01), xwMat); m.receiveShadow = true; world.add(m); }

// ---------- landmarks ----------
const LANDMARKS = [];
const lmExclude = [];
const mat = c => windowMat(c, false);
function box(w, h, d, color, x, z, y = 0, parent = world) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
function taper(w, d, h, k, color, x, z, y = 0) {
  const g = new THREE.BoxGeometry(w, h, d); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat(color)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; world.add(m); return m;
}
function antenna(x, z, y0, h) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, h, 6), new THREE.MeshLambertMaterial({ color: '#e8e8e8' })); m.position.set(x, y0 + h / 2, z); m.castShadow = true; world.add(m); }
function lm(name, ax, ay, topM, r = 60) { const [x, z] = W(ax, ay); LANDMARKS.push({ name, x, z, y: topM * M2W + 0.08 }); lmExclude.push([ax, ay, r]); }
{ // Willis Tower: nine bundled tubes
  const [cx, cz] = W(-300, -230), s = 0.115, hs = [[90, 108, 66], [90, 108, 66], [50, 90, 50]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) box(s, hs[i][j] * 4.1 * M2W, s, '#2b2f36', cx + (j - 1) * s, cz + (i - 1) * s);
  antenna(cx - 0.03, cz - 0.05, 108 * 4.1 * M2W, 85 * M2W); antenna(cx + 0.03, cz - 0.05, 108 * 4.1 * M2W, 85 * M2W);
  lm('Willis Tower', -300, -230, 527, 90);
}
{ // Trump Tower: setbacks
  const [cx, cz] = W(30, 375);
  box(0.36, 120 * M2W, 0.16, '#a8bccb', cx, cz); box(0.3, 230 * M2W, 0.13, '#a8bccb', cx + 0.02, cz); box(0.22, 355 * M2W, 0.1, '#b6c8d6', cx + 0.03, cz); antenna(cx + 0.03, cz, 355 * M2W, 68 * M2W);
  lm('Trump Tower', 30, 375, 423, 70);
}
{ const [x, z] = W(100, 875); taper(0.38, 0.24, 344 * M2W, 0.62, '#26292e', x, z); antenna(x - 0.04, z, 344 * M2W, 110 * M2W); antenna(x + 0.04, z, 344 * M2W, 110 * M2W); lm('Hancock Center', 100, 875, 457, 70); }
{ const [x, z] = W(210, 195); box(0.3, 346 * M2W, 0.3, '#eef0ee', x, z); lm('Aon Center', 210, 195, 346, 60); }
{ const [x, z] = W(360, 280); box(0.22, 120 * M2W, 0.13, '#6aa6b6', x, z); box(0.2, 120 * M2W, 0.12, '#79b3c2', x + 0.02, z, 120 * M2W); box(0.18, 123 * M2W, 0.11, '#86bfcc', x - 0.01, z, 240 * M2W); lm('St. Regis', 360, 280, 363, 50); }
{ const [x, z] = W(-10, 375); for (const dx of [-0.11, 0.11]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 179 * M2W, 16), mat('#efe9da')); m.position.set(x + dx, 179 * M2W / 2, z); m.castShadow = m.receiveShadow = true; world.add(m); } lm('Marina City', -10, 375, 179, 50); }
{ const [x, z] = W(-330, 380); box(0.55, 105 * M2W, 0.26, '#b99d79', x, z); lm('Merchandise Mart', -330, 380, 105, 70); }
{ const [x, z] = W(135, 440); box(0.14, 141 * M2W, 0.12, '#ddd2bd', x, z); lm('Tribune Tower', 135, 440, 141, 25); }
{ const [x, z] = W(90, 395); box(0.12, 130 * M2W, 0.14, '#f7f4ec', x, z); lm('Wrigley Building', 90, 395, 130, 25); }
{ const [x, z] = W(90, 800); box(0.05, 47 * M2W, 0.05, '#e6dbc0', x, z); lm('Water Tower', 90, 800, 47, 20); }
{ const [x, z] = W(-1900, 0); box(0.6, 38 * M2W, 0.48, '#9a4a3a', x, z); lm('United Center', -1900, 0, 38, 50); }
{ const [x, z] = W(470, -1330); box(0.8, 40 * M2W, 0.38, '#f1ede3', x, z); lm('Field Museum', 470, -1330, 40, 60); }
{ const [x, z] = W(1600, -5700); box(0.9, 45 * M2W, 0.38, '#efe7d6', x, z); lm('Museum of Science and Industry', 1600, -5700, 45, 60); }
{ const [x, z] = W(1350, -1230); const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#c9b48e')); m.position.set(x, 0.02, z); world.add(m); lm('Adler Planetarium', 1350, -1230, 20, 20); }
function bowl(ax, ay, rx, ry, h, color, field = '#7cb35b') {
  const [x, z] = W(ax, ay); const o = new THREE.Shape(); o.absellipse(0, 0, rx, ry, 0, Math.PI * 2);
  const hole = new THREE.Path(); hole.absellipse(0, 0, rx * 0.72, ry * 0.72, 0, Math.PI * 2, true); o.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(o, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color })); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true; world.add(m);
  const f = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshLambertMaterial({ color: field })); f.scale.set(rx * 0.74, ry * 0.74, 1); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.01, z); f.receiveShadow = true; world.add(f);
}
bowl(420, -1640, 0.5, 0.72, 0.2, '#c9c3b5'); lm('Soldier Field', 420, -1640, 40, 80);
bowl(-300, -3500, 0.55, 0.55, 0.22, '#e7e6e1'); lm('Rate Field', -300, -3500, 40, 70);
{ // Wrigley Field: grandstand around a quarter-circle outfield, home plate at Clark & Addison
  const [hx, hz] = W(-1095, 3585); const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 0.62, 0, Math.PI / 2, false); s.lineTo(0, 0);
  const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
  const field = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#5fa64a' })); field.position.set(hx + 0.08, 0.012, hz - 0.08); field.rotation.y = -Math.PI / 4 + Math.PI / 4; world.add(field);
  const st = new THREE.Shape(); st.absarc(0, 0, 0.8, -0.35, Math.PI / 2 + 0.35, false); st.absarc(0, 0, 0.62, Math.PI / 2 + 0.35, -0.35, true);
  const sg2 = new THREE.ExtrudeGeometry(st, { depth: 0.12, bevelEnabled: false }); sg2.rotateX(-Math.PI / 2);
  const stands = new THREE.Mesh(sg2, new THREE.MeshLambertMaterial({ color: '#3f6f52' })); stands.position.set(hx + 0.08, 0, hz - 0.08); stands.rotation.y = Math.PI; stands.castShadow = stands.receiveShadow = true; world.add(stands);
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshLambertMaterial({ color: '#c99a68' })); dirt.rotation.x = -Math.PI / 2; dirt.rotation.z = Math.PI / 4; dirt.position.set(hx + 0.2, 0.014, hz - 0.2); world.add(dirt);
  lm('Wrigley Field', -1060, 3600, 40, 90);
}
// note: stands rotated to wrap behind home plate; field fans out to the northeast
{ // Navy Pier with a turning wheel
  const [x0] = W(470, 0), [x1, z] = W(1080, 605);
  box(x1 - x0, 0.05, 0.42, new THREE.MeshLambertMaterial({ color: '#d9c7a4' }), (x0 + x1) / 2, z, -0.03);
  box(0.6, 0.12, 0.3, '#e8dfcc', x0 + 1.0, z); box(0.9, 0.09, 0.3, '#e8dfcc', x0 + 2.4, z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#efe6d2')); dome.position.set(x1 - 0.25, 0.02, z); dome.castShadow = true; world.add(dome);
  LANDMARKS.push({ name: 'Navy Pier', x: x0 + 2, z, y: 0.3 });
}
const wheel = new THREE.Group();
{
  const [wx, wz] = W(560, 640); const R = 0.5;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.018, 6, 48), new THREE.MeshLambertMaterial({ color: '#e9eef2' }));
  wheel.add(ring);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.006, R, 0.006), new THREE.MeshLambertMaterial({ color: '#cfd6dc' })); sp.position.set(Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
    const gd = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.06), new THREE.MeshLambertMaterial({ color: i % 2 ? '#e4002b' : '#41b6e6' })); gd.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(gd);
  }
  wheel.traverse(o => o.castShadow = true);
  wheel.rotation.y = Math.PI / 2; wheel.position.set(wx, R + 0.05, wz);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.03, R + 0.05, 0.25), new THREE.MeshLambertMaterial({ color: '#cfd6dc' })); legs.position.set(wx, (R + 0.05) / 2, wz); world.add(legs, wheel);
}
{ // Cloud Gate and Buckingham Fountain
  const [bx, bz] = W(170, 110); const bean = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 12), new THREE.MeshPhongMaterial({ color: '#d7dde3', shininess: 120, specular: '#ffffff' })); bean.scale.set(1.4, 0.55, 0.8); bean.position.set(bx, 0.03, bz); world.add(bean);
  LANDMARKS.push({ name: 'The Bean', x: bx, z: bz, y: 0.12 });
  const [fx, fz] = W(330, -500);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.015, 32), new THREE.MeshLambertMaterial({ color: '#e3b9a4' })); basin.position.set(fx, 0.008, fz); world.add(basin);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.017, 32), riverMat); pool.position.set(fx, 0.009, fz); world.add(pool);
  window.__jet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.012, 1, 8), new THREE.MeshLambertMaterial({ color: '#f1f8ff', transparent: true, opacity: 0.85 })); window.__jet.position.set(fx, 0.06, fz); world.add(window.__jet);
  LANDMARKS.push({ name: 'Buckingham Fountain', x: fx, z: fz, y: 0.15 });
  lmExclude.push([170, 110, 60]);
}

// ---------- buildings ----------
const DOWNTOWN = ['#c9d1d6', '#a9bcc8', '#8fa9bb', '#e8dcc4', '#d9c3a0', '#7d93a3', '#c6cdd0', '#efe6d4', '#9fc0cf', '#d4d9cf', '#c98f6b', '#b9a58c', '#e2cfae'];
const HOODS = ['#b5654a', '#a6553f', '#c27a5a', '#d9b48f', '#cfc2a8', '#9b5b45', '#e0d3bc', '#b98a6a', '#c9a98a', '#a8704f'];
const INDUSTRY = ['#cfc6b4', '#b9b3a6', '#d6cdb9', '#bdb7aa'];
const bld = [];
const CORE = [-50, -50];
for (let ax = LAND.x0; ax <= 4200; ax += 50) for (let ay = LAND.y0; ay <= LAND.y1; ay += 100) {
  const cx = ax + 25, cy = ay + 50;
  if (!onLand(cx, cy, 55) || inPark(cx, cy) || inAirport(cx, cy)) continue;
  if (riverDist(cx, cy) < 55 || xwayDist(cx, cy) < 45 || trackDist(cx, cy) < 28) continue;
  if (lmExclude.some(([lx, ly, r]) => Math.hypot(cx - lx, cy - ly) < r)) continue;
  const d = Math.hypot((cx - CORE[0]) * 1.1, cy - CORE[1]);
  const downtown = d < 1500 && cx > -1000 && cy > -1600 && cy < 1500;
  const far = d > 9000;
  if (far && rnd() > (MOBILE ? 0.35 : 0.6)) continue;
  if (MOBILE && !downtown && d > 4000 && rnd() > 0.55) continue;
  const industrial = !downtown && ((riverDist(cx, cy) < 500 && cy < 0) || (cy < -1500 && cx < -800 && rnd() < 0.25) || (xwayDist(cx, cy) < 250 && rnd() < 0.3));
  if (downtown) {
    const f = 1 - d / 1500, n = rnd() < 0.55 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const hm = 18 + f * (Math.pow(rnd(), 1.7) * 280 + 30) + rnd() * 15;
      bld.push({ x: cx + (rnd() - 0.5) * 4, y: n === 2 ? cy + (k ? 22 : -22) : cy, w: 26 + rnd() * 12, d: n === 2 ? 34 + rnd() * 6 : 56 + rnd() * 24, h: hm, c: pick(DOWNTOWN) });
    }
  } else if (industrial) {
    bld.push({ x: cx, y: cy, w: 36, d: 74 + rnd() * 8, h: 8 + rnd() * 6, c: pick(INDUSTRY) });
  } else {
    const mid = d < 4200 ? smooth(4200, 1500, d) : 0;
    const lakeside = cx > shoreX(cy) - 450 && cy > -6000;
    for (const side of [-1, 1]) {
      if (rnd() < 0.08) continue;
      let hm = 9 + rnd() * 6;
      if (mid > 0 && rnd() < mid * 0.7) hm = 15 + rnd() * 45 * mid;
      if (lakeside && rnd() < 0.5) hm = 25 + rnd() * 90;
      const w = 14 + rnd() * 3.5, D = 64 + rnd() * 16, y0 = cy + (rnd() - 0.5) * 4;
      if (hm > 22) { bld.push({ x: cx + side * 11, y: y0, w, d: D, h: hm, c: pick(DOWNTOWN.concat(HOODS)) }); continue; }
      // split the row into separate houses and flats with small gaps between them
      const segs = MOBILE ? 2 : 3, gap = 3, sd = (D - gap * (segs - 1)) / segs, c0 = pick(HOODS);
      for (let k = 0; k < segs; k++) bld.push({ x: cx + side * 11 + (rnd() - 0.5) * 1.5, y: y0 - D / 2 + sd / 2 + k * (sd + gap), w: w - rnd() * 2, d: sd, h: hm * (0.8 + rnd() * 0.4), c: rnd() < 0.6 ? c0 : pick(HOODS) });
    }
  }
}
const bGeo = new THREE.BoxGeometry(1, 1, 1); bGeo.translate(0, 0.5, 0);
const bMesh = new THREE.InstancedMesh(bGeo, windowMat('#ffffff', true), bld.length);
{
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  bld.forEach((b, i) => {
    const [x, z] = W(b.x, b.y);
    m4.makeScale(b.w / 100, Math.max(0.03, b.h * M2W), b.d / 100); m4.setPosition(x, 0, z);
    bMesh.setMatrixAt(i, m4); bMesh.setColorAt(i, col.set(b.c));
  });
  bMesh.castShadow = !MOBILE; bMesh.receiveShadow = true; world.add(bMesh);
}

// ---------- real buildings (OpenStreetMap / Overture footprints with heights), loaded by area ----------
const TILES = [{ name: 'loop', x0: -1800, x1: 1000, y0: -1500, y1: 1600 }];
const inTile = (t, x, y) => x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1;
const realMat = windowMat('#ffffff', 'merged');
// well-known towers keep their real colours
const LM_COL = [[-330, -235, 70, 150, '#2b2f36'], [40, 380, 60, 150, '#a8bccb'], [170, 920, 90, 150, '#2a2d33'], [210, 190, 80, 200, '#eef0ee'], [-10, 375, 45, 80, '#efe9da'], [-330, 380, 90, 50, '#b99d79'], [135, 440, 35, 80, '#ddd2bd'], [90, 395, 35, 80, '#f7f4ec']];
function buildTile(t, buf) {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x31424353) throw new Error('bad tile');
  const ox = dv.getFloat32(4, true), oy = dv.getFloat32(8, true), Q = dv.getFloat32(12, true), nB = dv.getUint32(16, true), nR = dv.getUint32(20, true), nP = dv.getUint32(24, true);
  let o = 28; const al = n => (n + 3) & ~3;
  const hs = new Uint16Array(buf, o, nB); o += al(nB * 2);
  const mhs = new Uint16Array(buf, o, nB); o += al(nB * 2);
  const rcs = new Uint8Array(buf, o, nB); o += al(nB);
  const kinds = new Uint8Array(buf, o, nB); o += al(nB);
  const rl = new Uint16Array(buf, o, nR); o += al(nR * 2);
  const pts = new Int16Array(buf, o, nP * 2);
  const pos = [], nor = [], col = [], edg = [], seed = [], c = new THREE.Color();
  let ri = 0, pi = 0;
  for (let b = 0; b < nB; b++) {
    const rings = [];
    for (let k = 0; k < rcs[b]; k++) { const n = rl[ri++], r = []; for (let j = 0; j < n; j++) { r.push([ox + pts[pi * 2] * Q, oy + pts[pi * 2 + 1] * Q]); pi++; } rings.push(r); }
    const outer = rings[0]; let cx = 0, cy = 0; for (const [x, y] of outer) { cx += x; cy += y; } cx /= outer.length; cy /= outer.length;
    if (!onLand(cx, cy, 4) || riverDist(cx, cy) < 22 || trackDist(cx, cy) < 9 || cx > 650) continue;
    const hm = hs[b] / 10, top = Math.max(0.012, hm * M2W), base = mhs[b] / 10 * M2W, kind = kinds[b] & 3;
    if (top <= base + 0.002) continue;
    const hsh = Math.abs(Math.sin(b * 12.9898 + cx * 0.013) * 43758.5453) % 1;
    const pal = kind === 1 ? INDUSTRY : hm > 38 ? DOWNTOWN : hm > 16 ? (hsh < 0.5 ? DOWNTOWN : HOODS) : HOODS;
    c.set(pal[Math.floor(hsh * pal.length)]);
    for (const [lx, ly, lr, lh, lc] of LM_COL) if (hm >= lh && Math.hypot(cx - lx, cy - ly) < lr) { c.set(lc); break; }
    const sx = cx / 100, sz = -cy / 100;
    const push = (x, y, z, nx, ny, nz, e0, e1, e2, e3) => { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); edg.push(e0, e1, e2, e3); seed.push(sx, sz); };
    const H = top - base;
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const a = r[i], bb = r[(i + 1) % r.length];
      const ax = a[0] / 100, az = -a[1] / 100, bx = bb[0] / 100, bz = -bb[1] / 100;
      const L = Math.hypot(bx - ax, bz - az); if (L < 1e-4) continue;
      const nx = (bb[1] - a[1]) / (L * 100), nz = (bb[0] - a[0]) / (L * 100);
      // triangle (A0, B0, B1): flip if it faces inward
      const flip = (nx * (bz - az) - nz * (bx - ax)) > 0;
      const A0 = [ax, base, az, 0, L, 0, H], B0 = [bx, base, bz, L, L, 0, H], B1 = [bx, top, bz, L, L, H, H], A1 = [ax, top, az, 0, L, H, H];
      const tri = flip ? [A0, B1, B0, A0, A1, B1] : [A0, B0, B1, A0, B1, A1];
      for (const v of tri) push(v[0], v[1], v[2], nx, 0, nz, v[3], v[4], v[5], v[6]);
    }
    const contour = outer.map(([x, y]) => new THREE.Vector2(x, y)), holes = rings.slice(1).map(r => r.map(([x, y]) => new THREE.Vector2(x, y)));
    const all = contour.concat(...holes);
    for (const [i0, i1, i2] of THREE.ShapeUtils.triangulateShape(contour, holes)) {
      const p0 = all[i0], p1 = all[i1], p2 = all[i2];
      // keep the roof facing up (world z is minus address y)
      const up = (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y) > 0;
      for (const p of up ? [p0, p1, p2] : [p0, p2, p1]) push(p.x / 100, top, -p.y / 100, 0, 1, 0, 1e3, 2e3, 1e3, 2e3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(edg, 4)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(seed, 2));
  const mesh = new THREE.Mesh(g, realMat); mesh.castShadow = !MOBILE; mesh.receiveShadow = true; world.add(mesh);
  // retire the stand-in buildings, trees and hand-made towers inside this area
  const m0 = new THREE.Matrix4().makeScale(0, 0, 0);
  bld.forEach((bd, i) => { if (inTile(t, bd.x, bd.y)) bMesh.setMatrixAt(i, m0); }); bMesh.instanceMatrix.needsUpdate = true;
  trees.forEach(([ax, ay, park], i) => { if (!park && inTile(t, ax, ay)) tMesh.setMatrixAt(i, m0); }); tMesh.instanceMatrix.needsUpdate = true;
  world.traverse(o => { if (o.isMesh && o.material && o.material.userData && o.material.userData.lm) { const wp = o.getWorldPosition(new THREE.Vector3()); const axx = wp.x * 100, ayy = -wp.z * 100; if (inTile(t, axx, ayy) && axx < 600) o.visible = false; } });
  t.mesh = mesh; t.count = pos.length / 3;
}
for (const t of TILES) fetch('./tiles/' + t.name + '.b64.txt').then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(s => { const bin = atob(s.trim()); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }).then(b => buildTile(t, b)).catch(e => console.warn('tile', t.name, e));

// ---------- trees ----------
const trees = [];
for (const [a, b, c, d] of RECTPARKS) for (let i = 0; i < (b - a) * (d - c) / 2200; i++) trees.push([a + rnd() * (b - a), c + rnd() * (d - c), true]);
for (const p of SHOREPARKS) for (let i = 0; i < (p.y1 - p.y0) * 0.7; i++) { const y = p.y0 + rnd() * (p.y1 - p.y0), sx = shoreX(y), x0 = p.x !== undefined ? p.x : sx - p.w; if (rnd() < 0.55) trees.push([x0 + rnd() * (sx - 40 - x0), y, true]); }
for (let i = 0; i < (MOBILE ? 9000 : 18000); i++) {
  const ax = LAND.x0 + rnd() * (4200 - LAND.x0), ay = LAND.y0 + rnd() * (LAND.y1 - LAND.y0);
  if (!onLand(ax, ay, 20) || inAirport(ax, ay) || riverDist(ax, ay) < 40 || xwayDist(ax, ay) < 25) continue;
  const park = inPark(ax, ay);
  if (!park) { const gx = ((ax % 50) + 50) % 50; if (rnd() < 0.6 || (gx > 8 && gx < 42)) continue; }
  trees.push([ax, ay, park]);
}
const tMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), trees.length);
{
  const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
  trees.forEach(([ax, ay, park], i) => { const [x, z] = W(ax, ay); const s = (park ? 0.07 : 0.05) * (0.7 + rnd() * 0.6); m4.compose(new THREE.Vector3(x, s * 0.9, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6), new THREE.Vector3(s, s * 1.1, s)); tMesh.setMatrixAt(i, m4); tMesh.setColorAt(i, col.set(pick(TREE_COLORS))); });
  tMesh.receiveShadow = true; world.add(tMesh);
}

// ---------- L tracks, stations, trains ----------
const pillarPos = [];
const stations = new Map();
const lineMats = {}, subMats = {};
for (const k in LINES) { lineMats[k] = new THREE.MeshLambertMaterial({ color: LINES[k].color, emissive: LINES[k].color, emissiveIntensity: 0 }); subMats[k] = new THREE.MeshBasicMaterial({ color: LINES[k].color, transparent: true, opacity: 0.28, depthWrite: false }); }
const lineGroups = {}; for (const k in LINES) { lineGroups[k] = new THREE.Group(); world.add(lineGroups[k]); }
const drawnSegs = new Set();
for (const r of ROUTES) {
  const A = toPts(r.main), Lp = r.loop ? toPts(r.loop, 'e') : [];
  const AL = A.concat(Lp);
  const off = offsetPoly(AL, r.off);
  // ribbon geometry split by surface type
  const key = r.line + r.main.length + (r.loop ? 'L' : '');
  if (!drawnSegs.has(r.id)) {
    drawnSegs.add(r.id);
    let run = [off[0]];
    const flush = () => {
      if (run.length < 2) { run = [run[run.length - 1]]; return; }
      const sub = run[0].sub && run[run.length - 1].sub && run.every((p, i) => i === run.length - 1 || p.sub);
      const g = polyGeom(run, sub ? 0.07 : 0.12, p => p.h + 0.004);
      const m = new THREE.Mesh(g, sub ? subMats[r.line] : lineMats[r.line]); m.receiveShadow = !sub; lineGroups[r.line].add(m);
      run = [run[run.length - 1]];
    };
    for (let i = 1; i < off.length; i++) { run.push(off[i]); if (off[i].sub !== off[i - 1].sub || i === off.length - 1) flush(); }
    for (let i = 0; i < off.length - 1; i++) {
      const a = off[i], b = off[i + 1]; if (a.t !== 'e') continue;
      const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(L / 0.32);
      for (let j = 0; j <= n; j++) { const t = n ? j / n : 0; pillarPos.push(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.h + (b.h - a.h) * t); }
    }
  }
  for (const p of AL) if (p.name) { const k2 = p.name + '|' + Math.round(p.x * 2) + '|' + Math.round(p.z * 2); if (!stations.has(k2)) stations.set(k2, { name: p.name, x: p.x, z: p.z, h: p.h, sub: p.sub, lines: new Set() }); stations.get(k2).lines.add(r.line); }
  // trip = out (with loop) + back
  const back = off.slice(0, A.length - 1).reverse();
  const trip = off.concat(back);
  const path = new Path(trip);
  const stops = [];
  trip.forEach((p, i) => { if (p.name && i < trip.length - 1) stops.push({ s: path.c[i], name: p.name, term: i === 0 || i === A.length - 1 && !r.loop }); });
  const tArr = [], tDep = [];
  let t = 0;
  stops.forEach((st, j) => {
    tArr.push(t); t += st.term ? 120 : 25; tDep.push(t);
    const next = j + 1 < stops.length ? stops[j + 1].s : path.L;
    t += (next - st.s) / 0.062 + 9;
  });
  r.path = path; r.stops = stops; r.tArr = tArr; r.tDep = tDep; r.T = t; r.turnS = path.c[off.length - 1];
  r.destOut = r.destOut || A[A.length - 1].name; r.destBack = A[0].name;
  r.nMax = Math.ceil(t / (r.hw[0] * 60));
}
{
  const pg = new THREE.BoxGeometry(0.022, 1, 0.022); pg.translate(0, 0.5, 0);
  const pm = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ color: '#4a4f57' }), pillarPos.length / 3);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < pillarPos.length / 3; i++) { m4.makeScale(1, pillarPos[i * 3 + 2], 1); m4.setPosition(pillarPos[i * 3], 0, pillarPos[i * 3 + 1]); pm.setMatrixAt(i, m4); }
  pm.castShadow = true; world.add(pm);
  const sg3 = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 12);
  const sm = new THREE.InstancedMesh(sg3, new THREE.MeshLambertMaterial({ color: '#ffffff' }), stations.size);
  let i = 0; for (const s of stations.values()) { m4.makeTranslation(s.x, s.h + 0.02, s.z); sm.setMatrixAt(i++, m4); }
  sm.castShadow = true; world.add(sm);
}
// trains
const CAR = { len: 0.3, gap: 0.03, n: 4 };
const fleet = []; ROUTES.forEach(r => { for (let k = 0; k < r.nMax; k++) fleet.push({ r, k }); });
const carGeo = new THREE.BoxGeometry(CAR.len, 0.09, 0.1), stripeGeo = new THREE.BoxGeometry(CAR.len * 0.97, 0.014, 0.104), winGeo = new THREE.BoxGeometry(CAR.len * 0.9, 0.026, 0.103);
const T_STRIPE = new THREE.Matrix4().makeTranslation(0, -0.024, 0), T_WIN = new THREE.Matrix4().makeTranslation(0, 0.014, 0), mTmp = new THREE.Matrix4();
const maxCars = fleet.length * CAR.n;
const mkCars = (sub) => {
  const body = new THREE.InstancedMesh(carGeo, sub ? new THREE.MeshBasicMaterial({ color: '#dfe3e8', transparent: true, opacity: 0.4, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: '#d5dade' }), maxCars);
  const stripe = new THREE.InstancedMesh(stripeGeo, sub ? new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0 }), maxCars);
  const win = new THREE.InstancedMesh(winGeo, sub ? new THREE.MeshBasicMaterial({ color: '#2a3340', transparent: true, opacity: 0.4, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: '#27313d', emissive: '#ffd79a', emissiveIntensity: 0 }), maxCars);
  body.castShadow = !sub; body.frustumCulled = stripe.frustumCulled = win.frustumCulled = false; body.count = stripe.count = win.count = 0;
  world.add(body, stripe, win); return { body, stripe, win, ref: [] };
};
const carsUp = mkCars(false), carsSub = mkCars(true);
const lineColor = {}; for (const k in LINES) lineColor[k] = new THREE.Color(LINES[k].color);
const hidden = new Set();

// ---------- expressway traffic ----------
const cars = [];
for (const k in xwPaths) { const p = xwPaths[k]; const n = Math.floor(p.L * (MOBILE ? 2 : 3.2)); for (let i = 0; i < n; i++) cars.push({ p, s: rnd() * p.L, dir: rnd() < 0.5 ? 1 : -1, v: 0.1 + rnd() * 0.05 }); }
const autoMat = new THREE.MeshLambertMaterial({ color: '#ffffff' }), autoNight = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const autos = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.03, 0.04), autoMat, cars.length); autos.frustumCulled = false; world.add(autos);
const AUTO_DAY = ['#e4002b', '#ffffff', '#2c3e50', '#7f8c8d', '#2f6fb0', '#f1c40f', '#1d1d1d', '#c0c6cc'];
const autoColDay = cars.map(() => new THREE.Color(pick(AUTO_DAY)));
const headC = new THREE.Color('#fff1c4'), tailC = new THREE.Color('#ff3b30');

// ---------- street traffic with signals, near the view ----------
const TCAP = MOBILE ? 900 : 2200, SCAP = 500;
const stGeo = new THREE.BoxGeometry(0.05, 0.024, 0.026); stGeo.translate(0, 0.012, 0);
const stCars = new THREE.InstancedMesh(stGeo, new THREE.MeshLambertMaterial({ color: '#ffffff' }), TCAP); stCars.count = 0; stCars.frustumCulled = false; stCars.castShadow = true; world.add(stCars);
const stNightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' }), stDayMat = stCars.material;
const stCol = Array.from({ length: TCAP }, () => new THREE.Color(pick(AUTO_DAY)));
const sigGeo = new THREE.BoxGeometry(0.016, 0.016, 0.016);
const sigMesh = new THREE.InstancedMesh(sigGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), SCAP); sigMesh.count = 0; sigMesh.frustumCulled = false; world.add(sigMesh);
const poleMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.05, 0.006).translate(0, 0.025, 0), new THREE.MeshLambertMaterial({ color: '#39404a' }), SCAP); poleMesh.count = 0; poleMesh.frustumCulled = false; world.add(poleMesh);
const SIG_C = [new THREE.Color('#38e07b'), new THREE.Color('#ffc634'), new THREE.Color('#ff4b4b')];
const CYCLE = 56;
function sigState(sg, ns) { // 0 green, 1 yellow, 2 red
  const t = (((simEpoch + sg.off) % CYCLE) + CYCLE) % CYCLE;
  if (ns) return t < 24 ? 0 : t < 27 ? 1 : 2;
  return t < 29 ? 2 : t < 53 ? 0 : 1;
}
const traffic = { lanes: [], sigs: [], cx: 1e9, cz: 1e9, zoom: 0, R: 0, on: false };
const okRoad = (x, y) => onLand(x, y, 30) && !inPark(x, y) && !inAirport(x, y) && riverDist(x, y) > 35 && xwayDist(x, y) > 30;
function buildTraffic(li) {
  const t = controls.target, a = innerWidth / innerHeight;
  const R = Math.min(17, VIEW_H * Math.max(a, 1.3) / camera.zoom * 1.25);
  Object.assign(traffic, { cx: t.x, cz: t.z, zoom: camera.zoom, R, lanes: [], sigs: [] });
  const cx = t.x * 100, cy = -t.z * 100, Ra = R * 100, STEP = 10, sigMap = new Map();
  const runs = (horiz, c, art) => {
    let st = null; const lo = Math.ceil(((horiz ? cx : cy) - Ra) / STEP) * STEP, hi = (horiz ? cx : cy) + Ra;
    for (let u = lo; u <= hi + STEP; u += STEP) {
      const good = u <= hi && okRoad(horiz ? u : c, horiz ? c : u);
      if (good && st === null) st = u;
      if (!good && st !== null) { if (u - STEP - st > 120) for (const dir of [1, -1]) traffic.lanes.push({ horiz, c, a0: st, a1: u - STEP, dir, art, cars: [], stops: [] }); st = null; }
    }
  };
  for (let x = Math.ceil((cx - Ra) / 200) * 200; x <= cx + Ra; x += 200) runs(false, x, x % 400 === 0);
  for (let y = Math.ceil((cy - Ra) / 200) * 200; y <= cy + Ra; y += 200) runs(true, y, y % 400 === 0);
  for (const L of traffic.lanes) {
    if (!L.art) continue;
    for (let u = Math.ceil(L.a0 / 400) * 400; u <= L.a1; u += 400) {
      const x = L.horiz ? u : L.c, y = L.horiz ? L.c : u;
      const key = x + ',' + y;
      let sg = sigMap.get(key);
      if (!sg) { if (!okRoad(x, y)) continue; sg = { x, y, off: ((x * 7919 + y * 104729) % 997 + 997) % 997 / 997 * CYCLE }; sigMap.set(key, sg); }
      const p = L.dir > 0 ? u - L.a0 - 14 : L.a1 - u - 14;
      if (p > 10) L.stops.push({ p, sg });
    }
    L.stops.sort((a, b) => a.p - b.p);
  }
  traffic.sigs = [...sigMap.values()].slice(0, SCAP / 2);
  // fill lanes with cars, busier at rush hour
  const busy = 0.35 + 0.65 * (smooth(5, 8, li.hour) * (1 - smooth(20, 24.5, li.hour)));
  let want = 0; for (const L of traffic.lanes) want += (L.a1 - L.a0) / (L.art ? 55 : 120) * busy;
  const k = Math.min(1, TCAP / Math.max(1, want));
  let n = 0;
  for (const L of traffic.lanes) {
    const len = L.a1 - L.a0, m = Math.floor(len / (L.art ? 55 : 120) * busy * k + rnd());
    for (let i = 0; i < m && n < TCAP; i++) L.cars.push({ p: len * (1 - (i + rnd() * 0.5) / Math.max(1, m)), v: 0, v0: (L.art ? 6.5 : 4.5) * (0.85 + rnd() * 0.3), id: n++ });
  }
}
function updateTraffic(dtSim, li) {
  const on = camera.zoom >= 1.5;
  if (!on) { if (traffic.on) { stCars.count = sigMesh.count = poleMesh.count = 0; traffic.on = false; } return; }
  const moved = Math.hypot(controls.target.x - traffic.cx, controls.target.z - traffic.cz);
  if (!traffic.on || moved > traffic.R * 0.35 || camera.zoom / traffic.zoom > 1.6 || traffic.zoom / camera.zoom > 1.3) buildTraffic(li);
  traffic.on = true;
  dtSim = Math.min(dtSim, 30); const nSub = Math.max(1, Math.ceil(dtSim / 0.5)), h = dtSim / nSub;
  for (const L of traffic.lanes) {
    const len = L.a1 - L.a0, cs = L.cars;
    for (let sI = 0; sI < nSub; sI++) {
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i];
        let limit = i > 0 ? cs[i - 1].p - 13 : 1e9;
        if (i > 0 && cs[i - 1].p < c.p) limit = 1e9; // leader just looped round
        for (const st of L.stops) {
          if (st.p < c.p - 1) continue;
          const state = sigState(st.sg, !L.horiz);
          if (state === 2 || (state === 1 && st.p - c.p > 10)) limit = Math.min(limit, st.p);
          break;
        }
        const want = clamp((limit - c.p - 2) * 0.55, 0, c.v0);
        c.v = Math.min(want, c.v + 3 * h);
        c.p += c.v * h;
      }
      if (cs.length && cs[0].p > len) { const c = cs.shift(); c.p = Math.min(-5, (cs.length ? cs[cs.length - 1].p : len) - 30) ; c.p = Math.max(c.p, -60); cs.push(c); }
    }
  }
  const nightOn = night.value > 0.5;
  stCars.material = nightOn ? stNightMat : stDayMat;
  let n = 0;
  for (const L of traffic.lanes) {
    const off = L.art ? 4 : 2.2, yaw = L.horiz ? (L.dir > 0 ? 0 : Math.PI) : (L.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    q4.setFromAxisAngle(up, yaw);
    for (const c of L.cars) {
      if (c.p < 0) continue;
      const u = L.dir > 0 ? L.a0 + c.p : L.a1 - c.p;
      const ax = L.horiz ? u : L.c + L.dir * off, ay = L.horiz ? L.c - L.dir * off : u;
      v3.set(ax / 100, 0, -ay / 100); m4.compose(v3, q4, sc); stCars.setMatrixAt(n, m4);
      stCars.setColorAt(n, nightOn ? (L.dir > 0 ? headC : tailC) : stCol[c.id]); n++;
    }
  }
  stCars.count = n; stCars.instanceMatrix.needsUpdate = true; if (stCars.instanceColor) stCars.instanceColor.needsUpdate = true;
  let k = 0;
  for (const sg of traffic.sigs) {
    for (const ns of [true, false]) {
      const ax = sg.x + (ns ? 9 : -9), ay = sg.y + (ns ? -9 : 9);
      m4.makeTranslation(ax / 100, 0, -ay / 100); poleMesh.setMatrixAt(k, m4);
      m4.makeTranslation(ax / 100, 0.056, -ay / 100); sigMesh.setMatrixAt(k, m4); sigMesh.setColorAt(k, SIG_C[sigState(sg, ns)]); k++;
    }
  }
  sigMesh.count = poleMesh.count = k; sigMesh.instanceMatrix.needsUpdate = poleMesh.instanceMatrix.needsUpdate = true; if (sigMesh.instanceColor) sigMesh.instanceColor.needsUpdate = true;
}

// ---------- boats ----------
const DAY_OF_MONTH = chiNow().d;
const BOAT_SEASON = (MONTH >= 5 && MONTH <= 10) || (MONTH === 4 && DAY_OF_MONTH >= 15) || (MONTH === 11 && DAY_OF_MONTH <= 15);
const SAIL_SEASON = MONTH >= 5 && MONTH <= 10, LAKE_SHIPS = MONTH >= 4 && MONTH <= 12;
function boatMesh(hull, top, len, wid) {
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.BoxGeometry(len, 0.026, wid), new THREE.MeshLambertMaterial({ color: hull })); h.position.y = 0.013; g.add(h);
  if (top) { const c = new THREE.Mesh(new THREE.BoxGeometry(len * 0.62, 0.02, wid * 0.8), new THREE.MeshLambertMaterial({ color: top })); c.position.set(-len * 0.05, 0.036, 0); g.add(c); }
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(len * 1.6, wid * 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); wake.position.set(-len * 1.25, 0.002, 0); g.add(wake);
  g.traverse(o => { if (o.isMesh && o !== wake) o.castShadow = true; }); world.add(g); return g;
}
const riverPath = (pts) => new Path(ptsXZ(pts).map(p => ({ ...p, h: 0.006 })));
const tourPts = RIVER.main.concat(RIVER.north.slice(1, 5));
const taxiPts = RIVER.main.concat(RIVER.south.slice(1, 4));
const BOATS = [];
const addBoat = (path, mesh, v, phase, dwell = 40) => BOATS.push({ path, mesh, v, phase, dwell });
if (BOAT_SEASON) {
  for (let i = 0; i < 3; i++) addBoat(riverPath(tourPts), boatMesh('#f4f4f0', '#1d3b5a', 0.2, 0.06), 0.05, i * 0.33);
  for (let i = 0; i < 2; i++) addBoat(riverPath(taxiPts), boatMesh('#f2c230', '#ffffff', 0.14, 0.05), 0.07, i * 0.5);
}
{ // a tow pushing barges up the South Branch, all year
  const g = boatMesh('#a83a2a', '#f1efe8', 0.1, 0.05);
  for (let j = 1; j <= 2; j++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.08), new THREE.MeshLambertMaterial({ color: '#6b5a48' })); b.position.set(0.06 + j * 0.25, 0.011, 0); b.castShadow = true; g.add(b); }
  addBoat(riverPath(RIVER.south), g, 0.025, 0.2, 120);
}
if (LAKE_SHIPS) {
  const g = boatMesh('#8e2b22', '#f1efe8', 0.9, 0.11); g.children[1].position.x = -0.32; g.children[1].scale.set(0.25, 2, 1);
  addBoat(new Path([{ x: 28, z: -120, h: -0.118 }, { x: 34, z: -20, h: -0.118 }, { x: 52, z: 90, h: -0.118 }]), g, 0.07, 0.1, 0);
}
const sails = [];
if (SAIL_SEASON) for (let i = 0; i < 12; i++) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.025), new THREE.MeshLambertMaterial({ color: '#ffffff' })); hull.position.y = 0.008; g.add(hull);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.02, 0, 0, 0.11, 0, 0.05, 0.02, 0], 3)); sg.computeVertexNormals();
  const sail = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: '#fbfaf4', side: THREE.DoubleSide })); sail.castShadow = true; g.add(sail);
  const [hx, hz] = W(800 + rnd() * 500, -500 + rnd() * 800); g.position.set(hx, -0.118, hz); world.add(g);
  sails.push({ g, cx: hx, cz: hz, r: 0.3 + rnd() * 0.6, ph: rnd() * 6, w: 0.01 + rnd() * 0.01 });
}
function updateBoats() {
  for (const b of BOATS) {
    const L = b.path.L, run = L / b.v, per = 2 * (run + b.dwell);
    const t = (((simEpoch / 1 + b.phase * per) % per) + per) % per;
    let s, back = false;
    if (t < run) s = t * b.v; else if (t < run + b.dwell) s = L; else if (t < 2 * run + b.dwell) { s = L - (t - run - b.dwell) * b.v; back = true; } else s = 0;
    s = clamp(s, 0.001, L - 0.001);
    b.path.at(s, P);
    const dx = back ? -P.dx : P.dx, dz = back ? -P.dz : P.dz;
    b.mesh.position.set(P.x + -dz * 0.07, P.y, P.z + dx * 0.07);
    b.mesh.rotation.y = Math.atan2(-dz, dx);
    const moving = t < run || (t > run + b.dwell && t < 2 * run + b.dwell);
    b.mesh.children[b.mesh.children.length - 1 - (b.mesh.children.length > 3 ? 2 : 0)].visible = moving;
  }
  for (const s of sails) { const a = s.ph + simEpoch * s.w; s.g.position.x = s.cx + Math.cos(a) * s.r; s.g.position.z = s.cz + Math.sin(a) * s.r; s.g.rotation.y = -a; }
}

// ---------- lake fog ----------
const fogU = { uTime, uAmt: { value: 0 }, uCol: { value: new THREE.Color('#eef3f6') } };
const fogMat = new THREE.ShaderMaterial({
  uniforms: fogU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'uniform float uTime; uniform float uAmt; uniform vec3 uCol; varying vec3 vW;\n' + NOISE + 'void main(){ vec2 q = vW.xz; float n = vn(q * 0.11 + vec2(uTime * 0.011, uTime * 0.004)) * 0.6 + vn(q * 0.37 - vec2(uTime * 0.02, 0.0)) * 0.4; gl_FragColor = vec4(uCol, uAmt * smoothstep(0.38, 0.86, n) * 0.8);\n#include <colorspace_fragment>\n}'
});
{
  const sh = new THREE.Shape();
  sh.moveTo(330 * 100 / 100, LAND.y1 / 100);
  for (const [x, y] of SHORE) sh.lineTo((x - 260) / 100, y / 100);
  sh.lineTo((SHORE[SHORE.length - 1][0] - 260) / 100, LAND.y0 / 100); sh.lineTo(330, LAND.y0 / 100);
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, 0.22, 0);
  const fog = new THREE.Mesh(g, fogMat); fog.renderOrder = 5; world.add(fog);
}
const fogDay = (doy) => { const v = Math.abs(Math.sin(doy * 12.9898 + 4.1) * 43758.5453) % 1; return v < 0.3 ? 1 : 0.35; };

// ---------- planes ----------
function makePlane(tail) {
  const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: '#f4f6f8' });
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 0.42, 8), white); f.rotation.z = Math.PI / 2; g.add(f);
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.008, 0.46), white); g.add(w);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.16), white); t.position.x = -0.19; g.add(t);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.008), new THREE.MeshLambertMaterial({ color: tail })); fin.position.set(-0.18, 0.05, 0); g.add(fin);
  g.traverse(o => o.castShadow = true); g.visible = false; world.add(g); return g;
}
const ORD_RW = W(-10400, 5600), MDW_RW = W(-5150, -6150);
const FLIGHTS = [
  { plane: makePlane('#1f4e9c'), from: [-40, 4.5, ORD_RW[1]], touch: [ORD_RW[0], 0.02, ORD_RW[1]], end: [-122, 0.02, ORD_RW[1]], dur: 420, off: 0 },
  { plane: makePlane('#c8102e'), from: [-40, 4.5, ORD_RW[1]], touch: [ORD_RW[0], 0.02, ORD_RW[1]], end: [-122, 0.02, ORD_RW[1]], dur: 420, off: 140 },
  { plane: makePlane('#f2a900'), from: [-40, 4.5, ORD_RW[1]], touch: [ORD_RW[0], 0.02, ORD_RW[1]], end: [-122, 0.02, ORD_RW[1]], dur: 420, off: 280 },
  { plane: makePlane('#304cb2'), from: [-20, 3.2, 80], touch: [MDW_RW[0], 0.02, MDW_RW[1]], end: [-57.4, 0.02, 54], dur: 360, off: 60 },
  { plane: makePlane('#5b6770'), depart: true, from: [-126, 0.02, -49.5], touch: [-118, 0.02, -49.5], end: [-160, 6, -40], dur: 300, off: 90 }
];

// ---------- clouds ----------
const clouds = [];
const cloudMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, flatShading: true });
for (let i = 0; i < 12; i++) {
  const g = new THREE.Group();
  for (let j = 0; j < 5; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.5 + rnd() * 0.5, 10, 8), cloudMat); s.position.set((rnd() - 0.5) * 2.4, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 1.2); s.scale.y = 0.55; s.castShadow = true; g.add(s); }
  g.position.set(-60 + rnd() * 90, 6 + rnd() * 2, -60 + rnd() * 110); g.scale.set(0.8 + rnd() * 0.8, 0.45, 0.8 + rnd() * 0.8); world.add(g); clouds.push(g);
}

// ---------- camera & controls ----------
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.09; controls.screenSpacePanning = false;
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
controls.minZoom = 0.09; controls.maxZoom = 14; controls.minPolarAngle = 0.25; controls.maxPolarAngle = 1.18; controls.zoomToCursor = true;
controls.listenToKeyEvents(window);
function setView(x, z, zoom) { controls.target.set(x, 0, z); const az = -0.32, el = 0.72; camera.position.set(x + Math.cos(el) * Math.cos(az) * 300, Math.sin(el) * 300, z - Math.cos(el) * Math.sin(az) * 300); camera.zoom = zoom; camera.updateProjectionMatrix(); controls.update(); }
function resize() {
  const a = innerWidth / innerHeight; camera.left = -VIEW_H * a; camera.right = VIEW_H * a; camera.top = VIEW_H; camera.bottom = -VIEW_H; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false); labelsDirty = true;
}
let labelsDirty = true;
addEventListener('resize', resize);
// paper grain over the whole picture, drawn once per resize
const grainEl = document.getElementById('grain');
function drawGrain() {
  if (!grainEl) return;
  const tile = document.createElement('canvas'); tile.width = tile.height = 180;
  const tc = tile.getContext('2d'), img = tc.createImageData(180, 180);
  for (let i = 0; i < img.data.length; i += 4) { const v = 205 + Math.random() * 50; img.data[i] = v; img.data[i + 1] = v * 0.985; img.data[i + 2] = v * 0.96; img.data[i + 3] = 255; }
  tc.putImageData(img, 0, 0);
  grainEl.width = innerWidth; grainEl.height = innerHeight;
  const g = grainEl.getContext('2d'); g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, innerWidth, innerHeight);
}
drawGrain(); addEventListener('resize', drawGrain);
controls.addEventListener('change', () => { labelsDirty = true; const t = controls.target; t.x = clamp(t.x, -130, 40); t.z = clamp(t.z, -131, 109); });
let fly = null;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function flyTo(x, z, zoom) {
  follow = null; updateFollowBtn();
  if (reduce) { const off = camera.position.clone().sub(controls.target); controls.target.set(x, 0, z); camera.position.set(x, 0, z).add(off); camera.zoom = zoom; camera.updateProjectionMatrix(); return; }
  fly = { t: 0, fx: controls.target.x, fz: controls.target.z, fzm: camera.zoom, x, z, zoom };
}

// ---------- labels ----------
const labelsEl = document.getElementById('labels');
const labels = [];
function addLabel(text, x, y, z, cls, minZ, maxZ = 99) { const el = document.createElement('div'); el.className = 'lb ' + cls; el.textContent = text; labelsEl.appendChild(el); labels.push({ el, v: new THREE.Vector3(x, y, z), minZ, maxZ, shown: false }); }
const MINOR = new Set(['Tribune Tower', 'Wrigley Building', 'Water Tower', 'Marina City', 'St. Regis', 'The Bean', 'Buckingham Fountain', 'Adler Planetarium']);
for (const l of LANDMARKS) addLabel(l.name, l.x, l.y, l.z, 'lm', MINOR.has(l.name) ? 2.4 : 1.1);
const seen = new Set();
for (const s of stations.values()) { const k = s.name + Math.round(s.x) + Math.round(s.z); if (seen.has(k)) continue; seen.add(k); addLabel(s.name, s.x, s.h + 0.09, s.z, 'st', 3.2); }
const HOODS_L = [['The Loop', -50, -100], ['River North', -250, 650], ['Streeterville', 330, 650], ['Gold Coast', 0, 1100], ['Old Town', -350, 1500], ['Lincoln Park', -700, 2200], ['Lakeview', -800, 3150], ['Roscoe Village', -2000, 3400], ['Uptown', -1000, 4650], ['Andersonville', -1550, 5300], ['Edgewater', -1100, 5800], ['Rogers Park', -1500, 7000], ['Evanston', -1200, 9500], ['Lincoln Square', -2300, 4600], ['Logan Square', -3000, 2700], ['Wicker Park', -1700, 1500], ['West Loop', -1100, 0], ['Pilsen', -1600, -1800], ['Little Village', -3600, -2600], ['Chinatown', -200, -2250], ['Bridgeport', -900, -3200], ['Bronzeville', 200, -4000], ['Hyde Park', 1300, -5300], ['South Shore', 2300, -7000], ['Humboldt Park', -3000, 1300], ['Avondale', -3100, 3300], ['Oak Park', -6600, 100], ['Jefferson Park', -5300, 5100], ['Garfield Park', -3800, -100], ['Englewood', -500, -6400], ['Chatham', -100, -8200]];
for (const [n, ax, ay] of HOODS_L) { const [x, z] = W(ax, ay); addLabel(n, x, 0.05, z, 'hood', 0.25, 2.2); }
{ const [x, z] = W(-1700, 3400); addLabel('Paulina, your stop', x, 0.42, z, 'home', 0.55); }
addLabel("O'Hare", ...(([x, z]) => [x, 0.2, z])(W(-11400, 5300)), 'lm', 0.12);
addLabel('Midway', ...(([x, z]) => [x, 0.2, z])(W(-5400, -5800)), 'lm', 0.2);
addLabel('Lake Michigan', 30, 0, -10, 'hood', 0.1, 1.5);
const tmpV = new THREE.Vector3();
function updateLabels() {
  labelsDirty = false; const z = camera.zoom, w = innerWidth, h = innerHeight;
  for (const l of labels) {
    let show = z >= l.minZ && z < l.maxZ;
    if (show) { tmpV.copy(l.v).project(camera); const x = (tmpV.x + 1) / 2 * w, y = (1 - tmpV.y) / 2 * h; show = x > -80 && x < w + 80 && y > -20 && y < h + 40; if (show) l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
    if (show !== l.shown) { l.el.style.display = show ? 'block' : 'none'; l.shown = show; }
  }
}

// ---------- time & sky ----------
const offsetCache = { t: 0, v: 0 };
function chicagoOffset(epoch) {
  if (Math.abs(epoch - offsetCache.t) < 600) return offsetCache.v;
  const d = new Date(epoch * 1000);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  const g = t => +parts.find(p => p.type === t).value;
  const asUTC = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute'), g('second'));
  offsetCache.t = epoch; offsetCache.v = Math.round((asUTC - d.getTime()) / 1000); return offsetCache.v;
}
let simEpoch = Date.now() / 1000, speed = 1, live = true;
function localInfo() {
  const off = chicagoOffset(simEpoch), loc = simEpoch + off;
  const sod = ((loc % 86400) + 86400) % 86400, d = new Date(loc * 1000);
  const start = Date.UTC(d.getUTCFullYear(), 0, 0), doy = Math.floor((loc * 1000 - start) / 86400000);
  return { sod, hour: sod / 3600, dow: d.getUTCDay(), doy, tz: off / 3600 };
}
function sunPos(li) {
  const lat = 41.88 * Math.PI / 180, lon = -87.63;
  const decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + li.doy) / 365);
  const B = 2 * Math.PI * (li.doy - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const solar = li.hour + (4 * (lon - 15 * li.tz) + eot) / 60, Ha = (solar - 12) * 15 * Math.PI / 180;
  const el = Math.asin(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(Ha));
  const az = Math.atan2(Math.sin(Ha), Math.cos(Ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)); // from south, + west
  return { el, az };
}
const C = (h) => new THREE.Color(h);
const SKY = { day: [C('#bfe0f2'), C('#efe9dc')], gold: [C('#f6c38f'), C('#f1dcc0')], dusk: [C('#4b4f86'), C('#d98f78')], night: [C('#0b1226'), C('#1d2547')] };
const tmpC1 = new THREE.Color(), tmpC2 = new THREE.Color();
let lastSkyCss = '';
function updateSky(li) {
  const { el, az } = sunPos(li), elD = el * 180 / Math.PI;
  const day = smooth(-4, 10, elD), gold = smooth(-6, 2, elD) * (1 - smooth(4, 16, elD));
  night.value = 1 - smooth(-8, 2, elD);
  const dx = -Math.sin(az) * Math.cos(Math.max(el, 0.12)), dz = Math.cos(az) * Math.cos(Math.max(el, 0.12)), dy = Math.sin(Math.max(el, 0.12));
  const t = controls.target;
  if (elD > -4) sun.position.set(t.x + dx * 80, dy * 80, t.z + dz * 80);
  else sun.position.set(t.x - 30, 70, t.z + 25); // moonlight from the south-east
  sun.target.position.copy(t);
  sun.color.set('#fff4e0').lerp(C('#ff9f5a'), gold * 0.8).lerp(C('#9fb4ff'), night.value);
  sun.intensity = 0.35 + 1.9 * day + 0.2 * gold;
  hemi.intensity = 0.45 + 0.75 * day;
  hemi.color.set('#dfefff').lerp(C('#ffd2a8'), gold * 0.6).lerp(C('#3a4a7a'), night.value);
  hemi.groundColor.set('#bfae8f').lerp(C('#161b2c'), night.value);
  landMat.color.copy(landDay).lerp(landNight, night.value * 0.85);
  parkMat.color.copy(parkDay).lerp(parkNight, night.value * 0.85);
  lakeMat.color.copy(waterDay).lerp(waterGold, gold * 0.35).lerp(waterNight, night.value);
  riverMat.color.copy(lakeMat.color);
  streetMat.color.set('#ffffff').lerp(C('#ffb45a'), night.value); streetMat.opacity = 0.12 + 0.6 * night.value;
  xwMat.color.set('#f5ead3').lerp(C('#2e3446'), night.value);
  for (const k in lineMats) lineMats[k].emissiveIntensity = 0.55 * night.value;
  carsUp.stripe.material.emissiveIntensity = 0.9 * night.value; carsUp.win.material.emissiveIntensity = 0.85 * night.value;
  cloudMat.color.set('#ffffff').lerp(C('#ffd9b8'), gold * 0.45).lerp(C('#3b4466'), night.value); cloudMat.opacity = (0.8 - 0.45 * night.value) * (1 - smooth(1.1, 2.4, camera.zoom)); for (const c of clouds) c.visible = cloudMat.opacity > 0.02;
  autos.material = night.value > 0.5 ? autoNight : autoMat;
  tmpC1.copy(SKY.day[0]).lerp(SKY.gold[0], gold).lerp(SKY.dusk[0], smooth(-2, -8, elD) * (1 - smooth(-10, -14, elD))).lerp(SKY.night[0], 1 - smooth(-14, -6, elD));
  tmpC2.copy(SKY.day[1]).lerp(SKY.gold[1], gold).lerp(SKY.dusk[1], smooth(-2, -8, elD) * (1 - smooth(-10, -14, elD))).lerp(SKY.night[1], 1 - smooth(-14, -6, elD));
  const css = `linear-gradient(180deg,#${tmpC1.getHexString()},#${tmpC2.getHexString()})`;
  if (css !== lastSkyCss) { document.body.style.background = css; lastSkyCss = css; }
  document.body.classList.toggle('night', night.value > 0.5);
  return elD;
}

// ---------- service model ----------
function headway(r, li) {
  const h = li.hour, wk = li.dow >= 1 && li.dow <= 5;
  if (r.hours) { const [a, b] = r.hours; const hh = h < 4 ? h + 24 : h; if (hh < a || hh >= b) return 0; }
  const peak = wk && ((h >= 6 && h < 9.5) || (h >= 15.5 && h < 18.5));
  if (r.rushOnly) return peak ? r.hw[0] : 0;
  if (!r.hours && (h >= 1 && h < 4)) return r.hw[3];
  if (peak) return r.hw[0];
  if (h >= 21 || h < 4.5) return r.hw[2];
  return r.hw[1];
}
const P = {};
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v3 = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
const counts = {};
function trainState(r, k) {
  const spacing = r.T / r.nMax, ph = (((simEpoch + k * spacing) % r.T) + r.T) % r.T;
  let lo = 0, hi = r.stops.length - 1;
  while (hi > lo) { const m = (lo + hi + 1) >> 1; if (r.tArr[m] <= ph) lo = m; else hi = m - 1; }
  const j = lo, st = r.stops[j];
  if (ph < r.tDep[j]) return { s: st.s, at: st.name, next: st.name, j };
  const nextS = j + 1 < r.stops.length ? r.stops[j + 1].s : r.path.L, nextT = j + 1 < r.stops.length ? r.tArr[j + 1] : r.T;
  const u = clamp((ph - r.tDep[j]) / (nextT - r.tDep[j]), 0, 1), f = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
  return { s: st.s + f * (nextS - st.s), at: null, next: r.stops[(j + 1) % r.stops.length].name, j };
}
function updateTrains(li) {
  let nu = 0, ns = 0; carsUp.ref.length = 0; carsSub.ref.length = 0;
  for (const k in LINES) counts[k] = 0;
  const vis = {};
  for (const r of ROUTES) { const h = headway(r, li); vis[r.id] = h ? Math.max(1, Math.round(h / r.hw[0])) : 0; }
  for (let fi = 0; fi < fleet.length; fi++) {
    const { r, k } = fleet[fi]; const m = vis[r.id];
    if (!m || k % m) continue;
    counts[r.line]++;
    if (hidden.has(r.line)) continue;
    const st = trainState(r, k);
    fleet[fi].pos = null;
    for (let c = 0; c < CAR.n; c++) {
      r.path.at(st.s - c * (CAR.len + CAR.gap) - CAR.len / 2, P);
      const nx = -P.dz, nz = P.dx;
      v3.set(P.x + nx * 0.03, P.y + 0.05, P.z + nz * 0.03);
      if (c === 0) fleet[fi].pos = v3.clone();
      q4.setFromAxisAngle(up, Math.atan2(-P.dz, P.dx));
      const set = P.sub ? carsSub : carsUp, i = P.sub ? ns++ : nu++;
      if (i >= maxCars) continue;
      m4.compose(v3, q4, sc); set.body.setMatrixAt(i, m4); set.stripe.setMatrixAt(i, mTmp.copy(m4).multiply(T_STRIPE)); set.win.setMatrixAt(i, mTmp.copy(m4).multiply(T_WIN));
      set.stripe.setColorAt(i, lineColor[r.line]); set.ref[i] = fi;
    }
  }
  carsUp.body.count = carsUp.stripe.count = carsUp.win.count = nu; carsSub.body.count = carsSub.stripe.count = carsSub.win.count = ns;
  for (const s of [carsUp, carsSub]) { s.body.instanceMatrix.needsUpdate = s.stripe.instanceMatrix.needsUpdate = s.win.instanceMatrix.needsUpdate = true; if (s.stripe.instanceColor) s.stripe.instanceColor.needsUpdate = true; }
}
function updateAutos(dt, li) {
  const busy = 0.35 + 0.65 * (smooth(5, 8, li.hour) * (1 - smooth(20, 24, li.hour)));
  const nightOn = night.value > 0.5;
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i];
    if (i % 100 > busy * 100) { m4.makeScale(0, 0, 0); autos.setMatrixAt(i, m4); continue; }
    c.s += c.dir * c.v * dt * (1.15 - busy * 0.4);
    c.p.at(c.s, P);
    const dx = P.dx * c.dir, dz = P.dz * c.dir, nx = -dz, nz = dx;
    v3.set(P.x + nx * 0.07, 0.035, P.z + nz * 0.07);
    q4.setFromAxisAngle(up, Math.atan2(-dz, dx)); m4.compose(v3, q4, sc); autos.setMatrixAt(i, m4);
    autos.setColorAt(i, nightOn ? (c.dir > 0 ? headC : tailC) : autoColDay[i]);
  }
  autos.instanceMatrix.needsUpdate = true; if (autos.instanceColor) autos.instanceColor.needsUpdate = true;
}
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function updatePlanes() {
  for (const f of FLIGHTS) {
    const u = (((simEpoch + f.off) % f.dur) + f.dur) % f.dur / f.dur;
    let p, q;
    if (f.depart) { if (u < 0.35) { p = lerp3(f.from, f.touch, (u / 0.35) ** 2); q = f.touch; } else { const t = (u - 0.35) / 0.65; p = lerp3(f.touch, f.end, t); q = f.end; } }
    else if (u < 0.75) { const t = u / 0.75; p = lerp3(f.from, f.touch, t); q = f.touch; } else { const t = (u - 0.75) / 0.25; p = lerp3(f.touch, f.end, 1 - (1 - t) ** 2); q = f.end; }
    f.plane.visible = u < 0.97;
    f.plane.position.set(p[0], p[1] + 0.06, p[2]);
    f.plane.lookAt(q[0], p[1] + 0.06 + (q[1] - p[1]) * 0.05, q[2]); f.plane.rotateY(-Math.PI / 2);
  }
}

// ---------- UI ----------
const linesEl = document.getElementById('lines');
for (const k in LINES) {
  const b = document.createElement('button'); b.dataset.line = k; b.setAttribute('aria-pressed', 'true');
  b.innerHTML = `<i style="background:${LINES[k].color}"></i><b>${LINES[k].name}</b><small>0</small>`;
  b.onclick = () => { if (hidden.has(k)) hidden.delete(k); else hidden.add(k); b.classList.toggle('off', hidden.has(k)); b.setAttribute('aria-pressed', String(!hidden.has(k))); lineGroups[k].visible = !hidden.has(k); };
  linesEl.appendChild(b);
}
const PLACES = [['The Loop', ...W(-50, -50), 1.4], ['Paulina', ...W(-1700, 3400), 3.2], ['Wrigley', ...W(-1060, 3600), 3.2], ['Navy Pier', ...W(700, 600), 2.6], ["O'Hare", ...W(-11000, 5400), 0.7], ['Whole city', -34, -6, 0.15]];
const placesEl = document.getElementById('places');
for (const [n, x, z, zm] of PLACES) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => flyTo(x, z, zm); placesEl.appendChild(b); }
const timeEl = document.getElementById('time'), skyEl = document.getElementById('sky'), slider = document.getElementById('slider'), liveBtn = document.getElementById('live');
const spBtns = [...document.querySelectorAll('[data-sp]')];
const setSpeed = s => { speed = s; spBtns.forEach(b => b.classList.toggle('on', +b.dataset.sp === s)); if (s !== 1) setLive(false); };
spBtns.forEach(b => b.onclick = () => setSpeed(+b.dataset.sp));
function setLive(v) { live = v; liveBtn.classList.toggle('on', v); if (v) { simEpoch = Date.now() / 1000; setSpeed(1); } }
liveBtn.onclick = () => setLive(true);
slider.oninput = () => { setLive(false); const li = localInfo(); simEpoch += (slider.value * 60 - li.sod); };
// train picking
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let follow = null, down = null, picked = null;
const card = document.getElementById('card'), followBtn = document.getElementById('cfollow');
function updateFollowBtn() { followBtn.textContent = follow !== null ? 'Following' : 'Follow'; followBtn.classList.toggle('on', follow !== null); }
followBtn.onclick = () => { follow = follow === null ? picked : null; updateFollowBtn(); if (follow !== null && camera.zoom < 2.5) fly = { t: 0, fx: controls.target.x, fz: controls.target.z, fzm: camera.zoom, x: controls.target.x, z: controls.target.z, zoom: 3 }; };
document.getElementById('cclose').onclick = () => { card.style.display = 'none'; picked = null; follow = null; updateFollowBtn(); };
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (follow !== null && e.button === 0) { follow = null; updateFollowBtn(); } });
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  let best = null;
  for (const s of [carsUp, carsSub]) { s.body.computeBoundingSphere(); const hit = ray.intersectObject(s.body, false)[0]; if (hit && (!best || hit.distance < best.d)) best = { d: hit.distance, fi: s.ref[hit.instanceId] }; }
  if (!best) { // generous pick: nearest train head on screen
    let bd = 28; for (let fi = 0; fi < fleet.length; fi++) { const p = fleet[fi].pos; if (!p || !fleet[fi].live) continue; tmpV.copy(p).project(camera); const x = (tmpV.x + 1) / 2 * innerWidth, y = (1 - tmpV.y) / 2 * innerHeight, d = Math.hypot(x - e.clientX, y - e.clientY); if (d < bd) { bd = d; best = { fi }; } }
  }
  if (best) { picked = best.fi; card.style.display = 'flex'; updateCard(); }
});
function updateCard() {
  if (picked === null) return;
  const f = fleet[picked], r = f.r, st = trainState(r, f.k);
  const dest = ((st.s % r.path.L) < r.turnS) ? r.destOut : r.destBack;
  document.getElementById('cdot').style.background = LINES[r.line].color;
  document.getElementById('cdot').textContent = LINES[r.line].name[0];
  document.getElementById('ctitle').textContent = `${LINES[r.line].name} Line to ${dest}`;
  document.getElementById('csub').textContent = f.live ? (st.at ? `Now at ${st.at}` : `Next stop: ${st.next}`) : 'Out of service now';
}

// ---------- loop ----------
setView(...W(-100, 150), MOBILE ? 1.3 : 1.8);
resize();
let last = performance.now(), cardT = 0, uiT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (live && speed === 1) simEpoch = Date.now() / 1000; else simEpoch += dt * speed;
  const li = localInfo();
  updateSky(li);
  for (const f of fleet) f.live = false;
  { // mark which trains are running for picking
    for (const r of ROUTES) { const h = headway(r, li); r.m = h ? Math.max(1, Math.round(h / r.hw[0])) : 0; }
    for (const f of fleet) f.live = !!f.r.m && f.k % f.r.m === 0 && !hidden.has(f.r.line);
  }
  updateTrains(li); updateAutos(dt * speed, li); updatePlanes(); updateTraffic(dt * speed, li); updateBoats();
  uTime.value = now / 1000;
  if (window.__foam) window.__foam.opacity = 0.55 + 0.25 * Math.sin(now / 1400);
  { const h = li.hour, morning = smooth(4.5, 6.5, h) * (1 - smooth(9.5, 11.5, h)); fogU.uAmt.value = morning * fogDay(li.doy) * 0.7 + 0.06 * night.value;
    fogU.uCol.value.set('#f4f7f9').lerp(C('#fbe6d4'), smooth(5, 6.5, h) * (1 - smooth(7, 8.5, h)) * 0.6).lerp(C('#2a3352'), night.value); }
  for (const c of clouds) { c.position.x += dt * 0.12 * speed; if (c.position.x > 40) c.position.x = -70; }
  wheel.rotation.x += dt * 0.06 * Math.min(speed, 10);
  if (window.__jet) { const on = li.hour >= 8 && li.hour < 23; window.__jet.visible = on; window.__jet.scale.y = 0.08 + Math.sin(now / 900) * 0.015; window.__jet.position.y = window.__jet.scale.y / 2 + 0.01; }
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 1.3); const e = fly.t < 0.5 ? 2 * fly.t * fly.t : 1 - (-2 * fly.t + 2) ** 2 / 2;
    const off = camera.position.clone().sub(controls.target);
    controls.target.set(fly.fx + (fly.x - fly.fx) * e, 0, fly.fz + (fly.z - fly.fz) * e); camera.position.copy(controls.target).add(off);
    camera.zoom = fly.fzm * Math.pow(fly.zoom / fly.fzm, e); camera.updateProjectionMatrix(); labelsDirty = true;
    if (fly.t >= 1) fly = null;
  }
  if (follow !== null && fleet[follow].pos) {
    const p = fleet[follow].pos, off = camera.position.clone().sub(controls.target);
    controls.target.x += (p.x - controls.target.x) * 0.08; controls.target.z += (p.z - controls.target.z) * 0.08; camera.position.copy(controls.target).add(off); labelsDirty = true;
  }
  controls.update();
  // shadow box follows the view
  const ext = clamp((camera.right - camera.left) / camera.zoom * 0.75, 4, 70);
  const sc2 = sun.shadow.camera; if (Math.abs(sc2.right - ext) > 0.5) { sc2.left = -ext; sc2.right = ext; sc2.top = ext; sc2.bottom = -ext; sc2.near = 1; sc2.far = 260; sc2.updateProjectionMatrix(); }
  renderer.shadowMap.enabled = ext < 60;
  renderer.render(scene, camera);
  if (labelsDirty) updateLabels();
  if (now - uiT > 250) {
    uiT = now;
    const hh = Math.floor(li.hour), mm = Math.floor((li.hour - hh) * 60);
    timeEl.textContent = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
    const elD = sunPos(li).el * 180 / Math.PI;
    skyEl.textContent = elD > 8 ? 'Daylight' : elD > -1 ? (li.hour < 12 ? 'Sunrise' : 'Sunset') : elD > -10 ? 'Twilight' : 'Night';
    if (document.activeElement !== slider) slider.value = Math.floor(li.sod / 60);
    for (const b of linesEl.children) b.querySelector('small').textContent = counts[b.dataset.line] || 0;
    updateCard();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__sc = { TILES, scene, camera, controls, ROUTES, fleet, bld, stations, flyTo, setView, W, setLive, get simEpoch() { return simEpoch; }, set simEpoch(v) { simEpoch = v; } };
}
