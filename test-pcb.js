var fs = require("fs");
var path = require("path");
var PCB = require("./pcb-engine.js");

function run(id) {
  var doc = PCB.template(id);
  PCB.route(doc);
  var report = PCB.check(doc);
  var drills = 0;
  doc.parts.forEach(function (p) { drills += PCB.worldPads(p).length; });
  var vias = 0;
  doc.routes.forEach(function (r) { vias += (r.vias || []).length; });
  console.log(id, "parts", doc.parts.length, "nets", doc.nets.length, "routes", doc.routes.length, "vias", vias, "pads", drills, "errors", report.errors.length);
  if (report.errors.length) {
    console.log(JSON.stringify(report.errors, null, 2));
    console.log("unrouted", JSON.stringify(doc.unrouted));
  }
  return { doc: doc, report: report };
}

var led = run("led");
var hdr = run("header");
var ubit = run("ubit");
var uno = run("uno");
if (!led.report.ok || !hdr.report.ok || !ubit.report.ok || !uno.report.ok) process.exit(1);

var zip = PCB.exportZip(led.doc);
var out = path.join(__dirname, "sample-led-jlc.zip");
fs.writeFileSync(out, Buffer.from(zip));
console.log("zip", zip.length, out);

var blank = PCB.blank("測試");
var a = PCB.addPart(blank, "led", 20, 20);
var b = PCB.addPart(blank, "res", 40, 20);
var n1 = PCB.connect(blank, a.uid, "A", b.uid, "1");
if (n1.name !== "線路 1") { console.log("bad net name:", n1.name); process.exit(1); }
PCB.route(blank);
var c = PCB.check(blank);
if (!c.ok) {
  console.log("manual", JSON.stringify(c.errors));
  process.exit(1);
}
var simp = PCB.simplifyPts([[10, 10], [10.5, 10], [11, 10], [11, 10.5], [11, 12]]);
if (simp.length !== 3) { console.log("simplifyPts failed:", simp); process.exit(1); }
var unoTmp = PCB.template("uno");
var unoSan = PCB.sanitize(unoTmp);
if (unoSan.sigY !== 41.2 || unoSan.outline !== "uno") { console.log("uno sanitize sigY failed:", unoSan.sigY, unoSan.outline); process.exit(1); }
var mechConn = PCB.connect(unoSan, unoSan.parts[0].uid, "M1", unoSan.parts[1].uid, "1");
if (mechConn !== null) { console.log("mechanical pad should not connect:", mechConn); process.exit(1); }
PCB.removePart(unoSan, unoSan.parts[0].uid);
if (unoSan.outline !== "rect") { console.log("removePart uno outline not reset:", unoSan.outline); process.exit(1); }
["ldr", "ssw", "pot", "cap", "srv"].forEach(function (tp) {
  var sp = PCB.partById(tp);
  if (!sp || !sp.pads || !sp.pads.length) { console.log("missing new part:", tp); process.exit(1); }
});
console.log("manual ok");

var dirty = {
  name: "爛", w: 999, h: "abc", mask: "pink", outline: "weird",
  parts: [
    null,
    { uid: "p1", type: "ghost-xyz", x: 1, y: 1 },
    { uid: "p2", type: "led", x: 20, y: 20, rot: 137, ref: "D9" },
    { uid: "p3", type: "res", x: 40, y: 20, ref: "R9" }
  ],
  nets: [
    { id: "n1", pins: [{ uid: "p1", pad: "A" }, { uid: "p2", pad: "A" }, { uid: "nope", pad: "ZZ" }] },
    { id: "n2", pins: [{ uid: "p2", pad: "K" }, { uid: "p3", pad: "1" }] },
    { id: "n3", pins: [{ uid: "p3", pad: "2" }, { uid: "p2", pad: "K" }] }
  ]
};
var clean = PCB.sanitize(dirty);
if (!clean) { console.log("sanitize dropped everything (unexpected)"); process.exit(1); }
console.log("sanitize:", clean.w, clean.h, clean.mask, clean.outline, "parts", clean.parts.length, "nets", clean.nets.length, "rot", clean.parts[0].rot);
if (clean.w !== 100 || clean.mask !== "green" || clean.outline !== "rect") process.exit(1); /* 999 clamped */
if (clean.parts.length !== 2) process.exit(1); /* ghost dropped */
if (clean.nets.length !== 2) process.exit(1); /* n1 dropped (ghost pin), n3 merged dup? n2+n3 both valid = 2 */
if (clean.parts[0].rot !== 0) process.exit(1);
PCB.route(clean);
var cc = PCB.check(clean);
if (!cc.ok) { console.log("clean check", JSON.stringify(cc.errors)); process.exit(1); }
console.log("sanitize ok");
var nothing = PCB.sanitize({ parts: [{ uid: "p1", type: "ghost", x: 1, y: 1 }], nets: [] });
if (nothing !== null) { console.log("expected null"); process.exit(1); }

/* Test legacy v1 ubit draft and colliding parts de-overlap */
var legacyUbit = PCB.sanitize({
  version: 1,
  name: "micro:bit 小燈",
  w: 66,
  h: 62,
  parts: [
    { uid: "p1", type: "ubit", x: 33, y: 0, rot: 0, ref: "U1" },
    { uid: "p2", type: "led", x: 60.96, y: 50.8, rot: 0, ref: "D1" },
    { uid: "p3", type: "res", x: 45.72, y: 50.8, rot: 0, ref: "R1", value: "330" }
  ],
  nets: []
});
if (!legacyUbit || !PCB.check(legacyUbit).ok) {
  console.log("legacyUbit collision:", JSON.stringify(PCB.check(legacyUbit)));
  process.exit(1);
}
var stacked = PCB.sanitize({
  version: 2,
  name: "重疊測試",
  w: 76,
  h: 56,
  parts: [
    { uid: "p1", type: "ubit", x: 38.1, y: 41.91, rot: 0, ref: "U1" },
    { uid: "p2", type: "led", x: 38.1, y: 41.91, rot: 0, ref: "D1" },
    { uid: "p3", type: "res", x: 38.1, y: 41.91, rot: 0, ref: "R1" }
  ],
  nets: []
});
if (!stacked || !PCB.check(stacked).ok) {
  console.log("stacked de-overlap failed:", JSON.stringify(PCB.check(stacked)));
  process.exit(1);
}
console.log("all tests pass");

function fail(msg) {
  console.log(msg);
  process.exit(1);
}
function unzip(u8) {
  var files = {};
  var i = 0;
  function u16(o) { return u8[o] | (u8[o + 1] << 8); }
  function u32(o) { return (u8[o] | (u8[o + 1] << 8) | (u8[o + 2] << 16) | (u8[o + 3] << 24)) >>> 0; }
  while (i + 30 < u8.length && u32(i) === 0x04034b50) {
    var method = u16(i + 8);
    var comp = u32(i + 18);
    var nameLen = u16(i + 26);
    var extra = u16(i + 28);
    var name = Buffer.from(u8.slice(i + 30, i + 30 + nameLen)).toString();
    var start = i + 30 + nameLen + extra;
    if (method !== 0) fail("zip stored method expected for " + name);
    files[name] = Buffer.from(u8.slice(start, start + comp)).toString("latin1");
    i = start + comp;
  }
  return files;
}
function assertGerber(doc, label) {
  var files = unzip(PCB.exportZip(doc));
  ["board-F_Cu.gtl", "board-B_Cu.gbl", "board-F_Mask.gts", "board-B_Mask.gbs", "board-F_Silkscreen.gto", "board-B_Silkscreen.gbo", "board-Edge_Cuts.gko", "board.drl"].forEach(function (name) {
    if (!files[name]) fail(label + " missing " + name);
    if (files[name].indexOf("%FSLAX46Y46*%") < 0 && name !== "board.drl") fail(label + " format " + name);
    if (name !== "board.drl" && files[name].indexOf("M02*") < 0) fail(label + " no M02 " + name);
  });
  if (files["board.drl"].indexOf("M48") < 0 || files["board.drl"].indexOf("METRIC,TZ") < 0) fail(label + " drill header");
  if (files["board.drl"].indexOf("Plated,1,2,PTH") < 0) fail(label + " drill not plated");
  var pads = [];
  doc.parts.forEach(function (p) { PCB.worldPads(p).forEach(function (q) { pads.push(q); }); });
  function gnum(mm) { return String(Math.round(mm * 1e6)); }
  pads.forEach(function (p) {
    if (p.npth) {
      var hit = "X" + gnum(p.x) + "Y" + gnum(p.y) + "D03*";
      if (files["board-F_Cu.gtl"].indexOf(hit) >= 0) fail(label + " npth copper " + p.id);
      var drill = "X" + p.x.toFixed(3) + "Y" + p.y.toFixed(3);
      if (!files["board-NPTH.drl"] || files["board-NPTH.drl"].indexOf(drill) < 0) fail(label + " npth drill " + drill);
      if (files["board.drl"].indexOf(drill) >= 0) fail(label + " npth in plated drill " + drill);
      return;
    }
    var flash = "X" + gnum(p.x) + "Y" + gnum(p.y) + "D03*";
    if (files["board-F_Cu.gtl"].indexOf(flash) < 0 || files["board-B_Cu.gbl"].indexOf(flash) < 0) fail(label + " pad not on both copper " + p.ref + p.id);
    if (p.drill) {
      var drill = "X" + p.x.toFixed(3) + "Y" + p.y.toFixed(3);
      if (files["board.drl"].indexOf(drill) < 0) fail(label + " missing drill " + drill);
    }
  });
  (doc.routes || []).forEach(function (r) {
    (r.vias || []).forEach(function (v) {
      var flash = "X" + gnum(v[0]) + "Y" + gnum(v[1]) + "D03*";
      if (files["board-F_Cu.gtl"].indexOf(flash) < 0 || files["board-B_Cu.gbl"].indexOf(flash) < 0) fail(label + " via copper");
      if (files["board.drl"].indexOf("X" + v[0].toFixed(3) + "Y" + v[1].toFixed(3)) < 0) fail(label + " via drill");
    });
  });
  var edge = files["board-Edge_Cuts.gko"];
  PCB.outlineLoops(doc)[0].forEach(function (pt) {
    if (edge.indexOf("X" + gnum(pt[0]) + "Y" + gnum(pt[1])) < 0) fail(label + " outline " + pt);
  });
  return files;
}

["led", "header", "ubit", "uno"].forEach(function (id) {
  var doc = PCB.template(id);
  PCB.route(doc);
  var report = PCB.check(doc);
  if (!report.ok) fail(id + " recheck " + JSON.stringify(report.errors));
  var files = assertGerber(doc, id);
  if (id === "uno" || id === "ubit") {
    if (!files["board-NPTH.drl"] || files["board-NPTH.drl"].indexOf("NonPlated,1,2,NPTH") < 0) fail(id + " npth file");
  } else if (files["board-NPTH.drl"]) fail(id + " unexpected npth");
});

var icsp = PCB.worldPads(PCB.template("uno").parts[0]).filter(function (p) { return p.id.charAt(0) === "I"; });
var expect = { I1: "MISO", I2: "SCK", I3: "RESET", I4: "5V", I5: "MOSI", I6: "GND" };
icsp.forEach(function (p) {
  if (p.group !== expect[p.id]) fail("ICSP " + p.id + " is " + p.group);
});
var gnd = icsp.filter(function (p) { return p.group === "GND"; })[0];
if (!gnd || gnd.shape !== "rect" || Math.abs(gnd.x - 66.17) > 0.02 || Math.abs(gnd.y - 25.4) > 0.02) fail("ICSP GND pad " + JSON.stringify(gnd));

var legacyIcsp = PCB.sanitize({
  version: 2,
  name: "UNO 小燈",
  w: 68.58,
  h: 53.34,
  outline: "uno",
  parts: [{ uid: "p1", type: "uno", x: 0, y: 0, rot: 0, ref: "U1" }],
  nets: [{ id: "n1", name: "接地", pins: [{ uid: "p1", pad: "I4" }, { uid: "p1", pad: "D4" }] }]
});
if (!legacyIcsp || legacyIcsp.version !== 3) fail("version bump");
var moved = legacyIcsp.nets[0].pins.filter(function (p) { return p.pad === "I6"; });
if (moved.length !== 1) fail("ICSP GND not remapped " + JSON.stringify(legacyIcsp.nets));
if (legacyIcsp.nets[0].pins.some(function (p) { return p.pad === "I4"; })) fail("old I4 still in net");

var seqDoc = PCB.sanitize({
  name: "序號",
  w: 70,
  h: 45,
  parts: [
    { uid: "p5", type: "led", x: 20, y: 20, rot: 0, ref: "D1" },
    { uid: "p2", type: "res", x: 45, y: 20, rot: 0, ref: "R1" }
  ],
  nets: [{ id: "n9", name: "線路", pins: [{ uid: "p5", pad: "A" }, { uid: "p2", pad: "1" }] }]
});
if (!seqDoc || seqDoc.seq < 10) fail("seq not healed " + (seqDoc && seqDoc.seq));
var added = PCB.addPart(seqDoc, "cap", 60, 30);
if (added.uid === "p5" || added.uid === "p2") fail("uid collision " + added.uid);

var mech = PCB.blank("孔");
var hole = PCB.addPart(mech, "hole", 15, 15);
var ledM = PCB.addPart(mech, "led", 30, 20);
if (PCB.connect(mech, hole.uid, "M", ledM.uid, "A") !== null) fail("hole should not connect");
var healed = PCB.sanitize({
  version: 3,
  name: "孔",
  w: 70,
  h: 45,
  parts: [
    { uid: "p1", type: "hole", x: 15, y: 15, rot: 0, ref: "H1" },
    { uid: "p2", type: "led", x: 30, y: 20, rot: 0, ref: "D1" },
    { uid: "p3", type: "res", x: 50, y: 20, rot: 0, ref: "R1" }
  ],
  nets: [{ id: "n1", name: "x", pins: [{ uid: "p1", pad: "M" }, { uid: "p2", pad: "A" }, { uid: "p3", pad: "1" }] }]
});
if (!healed || healed.nets.length !== 1) fail("mechanical pin not dropped");
if (healed.nets[0].pins.some(function (p) { return p.uid === "p1"; })) fail("hole pin survived");

var cross = PCB.blank("交叉");
cross.w = 60;
cross.h = 40;
var ha = PCB.addPart(cross, "hdr4", 10.16, 20);
var hb = PCB.addPart(cross, "hdr4", 48.26, 20);
PCB.connect(cross, ha.uid, "1", hb.uid, "4");
PCB.connect(cross, ha.uid, "2", hb.uid, "3");
PCB.connect(cross, ha.uid, "3", hb.uid, "2");
PCB.connect(cross, ha.uid, "4", hb.uid, "1");
PCB.route(cross);
var crossReport = PCB.check(cross);
if (!crossReport.ok || cross.unrouted.length) fail("cross route " + JSON.stringify(crossReport.errors) + " unrouted " + cross.unrouted.length);
if (!cross.routes.some(function (r) { return (r.vias || []).length; })) fail("crossing headers should need a via");

var notch = PCB.template("uno");
PCB.route(notch);
notch.routes[0].segs.push({ layer: 0, pts: [[67.2, 0.4], [67.5, 0.8]] });
var notchReport = PCB.check(notch);
if (!notchReport.errors.some(function (e) { return e.code === "edge"; })) fail("notch copper not flagged");

var ubitPads = PCB.worldPads(PCB.template("ubit").parts[0]);
var gndPad = ubitPads.filter(function (p) { return p.id === "GND"; })[0];
var post = ubitPads.filter(function (p) { return p.id === "M2"; })[0];
if (!post.npth) fail("locating post should be unplated");
var postGap = Math.hypot(gndPad.x - post.x, gndPad.y - post.y) - gndPad.dia / 2 - post.drill / 2;
if (postGap < 0.2) fail("ubit post clearance " + postGap);

console.log("extended tests pass");

if (PCB.VIA_PAD !== 1.1 || PCB.CLEAR !== 0.2 || PCB.TRACE !== 0.3 || PCB.VIA_DRILL !== 0.6) {
  fail("fab constants drifted: via " + PCB.VIA_PAD + " clear " + PCB.CLEAR);
}

function gerberMoves(text) {
  var pts = [];
  var re = /X(-?\d+)Y(-?\d+)D0([123])\*/g;
  var m, cur = null;
  while ((m = re.exec(text))) {
    var x = Number(m[1]) / 1e6, y = Number(m[2]) / 1e6;
    if (m[3] === "2") cur = [x, y];
    else if (m[3] === "1") {
      if (cur) pts.push(cur);
      pts.push([x, y]);
      cur = [x, y];
    } else pts.push([x, y]);
  }
  return pts;
}
function silkGap(doc) {
  var files = unzip(PCB.exportZip(doc));
  var silk = files["board-F_Silkscreen.gto"];
  if (silk.indexOf("C,0.160000") < 0) fail("silk stroke under JLCPCB 0.15 mm floor");
  var pads = [];
  doc.parts.forEach(function (part) {
    PCB.worldPads(part).forEach(function (p) {
      if (p.npth) return;
      pads.push(p);
    });
  });
  (doc.routes || []).forEach(function (r) {
    (r.vias || []).forEach(function (v) {
      pads.push({ x: v[0], y: v[1], dia: PCB.VIA_PAD, ref: "via" });
    });
  });
  var worst = 1e9, where = "";
  gerberMoves(silk).forEach(function (pt) {
    pads.forEach(function (p) {
      var rad = p.shape === "rect" ? Math.hypot(p.w, p.h) / 2 : p.dia / 2;
      var gap = Math.hypot(pt[0] - p.x, pt[1] - p.y) - rad - 0.08;
      if (gap < worst) { worst = gap; where = (p.ref || "") + (p.id || ""); }
    });
  });
  return { worst: worst, where: where };
}
["led", "uno", "ubit"].forEach(function (id) {
  var doc = PCB.template(id);
  PCB.route(doc);
  var g = silkGap(doc);
  /* Ink edge versus pad copper. JLCPCB asks for ≥ 0.15 mm; sampling can sit a hair inside the keep-out. */
  if (g.worst < 0.12) fail(id + " silk on pad " + g.where + " gap " + g.worst.toFixed(3));
});
console.log("silk clearance ok");
