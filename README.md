# TinkerPCB

**Your first PCB creator · 你的第一個電路板創作器**

[**Live Demo → cloofsiu.github.io/TinkerPCB**](https://cloofsiu.github.io/TinkerPCB/) · [**English Demo (`?lang=en`)**](https://cloofsiu.github.io/TinkerPCB/?lang=en)

![TinkerPCB micro:bit 3D View](preview/ubit_3d.png)

**TinkerPCB** is a zero-install, single-lesson PCB design tool created for primary and junior-secondary STEM classrooms. Instead of overwhelming beginners with schematic capture, footprint assignment, and complex CAD menus, students go from a blank board to a real, manufacturable 2-layer PCB in four steps:

1. **Drag a part** onto the green board.
2. **Tap two gold pads** to connect them — the built-in 2-layer auto-router routes the copper traces automatically.
3. **Inspect in 3D** — orbit smoothly with WebGL (Three.js), flip underneath to inspect bottom-layer copper traces, and preview docked boards.
4. **Download the factory `.zip`** — exports standard Gerber (`RS-274X`) and Excellon drill files ready for 2-layer PCB fabrication (e.g. JLCPCB standard process).

| Arduino UNO Shield (3D Stack) | Arduino UNO Shield (2D Layout) |
| :---: | :---: |
| ![UNO 3D View](preview/uno_3d.png) | ![UNO 2D View](preview/uno_2d.png) |

---

## Classroom-First Features

- **15 Hand-Solder Through-Hole (THT) Parts Library**
  - **5mm LED** (`Red` / `Amber` / `Green` / `Blue` / `White`, round Anode `A` + square Cathode `K` with flat lens mark), **1/4W Axial Resistor** (`220Ω`, `330Ω`, `470Ω`, `1kΩ`, `4.7kΩ`, `10kΩ` with real 4-band EIA colour codes), **GL5528 Light Sensor (LDR)**, **6×6mm Tactile Pushbutton** (internal pin-pair continuity modelled automatically), **SS-12D00 Slide Switch**, **Potentiometer (`10kΩ` / `100kΩ`)**, **Radial Capacitor (`100nF` / `10µF` / `100µF`)**, **12mm Buzzer (`TMB12A05`)**, **CR2032 Coin-Cell Holder (`BS-7` / `Keystone 106`, `20.32mm` pitch)**, **G·V·S 3-Pin Servo/Sensor Header**, **1×3 & 1×4 2.54mm Pin Headers**, and **M3 Mounting Holes**.
- **BBC micro:bit hand-solder breakout**
  - 21 active micro:bit V2 signals (`P0`, `P1`, `P2`, `3V`, `GND` plus `P3`–`P20`) on staggered through-hole pads a class can solder by hand. The body outline follows the **4UCON 17809** housing (`56.8 × 8.8mm`, two rows `1.9mm` apart, unplated locating holes).
  - This is **not** that socket's 80-pin, `1.27mm` land pattern. A factory 4UCON 17809 will not drop onto these pads. The 3D view shows an upright micro:bit as a teaching picture.
- **Arduino UNO R3 Shield Mode**
  - Dropping the Arduino UNO socket sets the board to the official UNO R3 shield outline (`68.58 × 53.34mm`) with Power, Analog, Digital, and ICSP headers. ICSP names match the Arduino shield footprint (MISO, SCK, RESET / 5V, MOSI, GND). Mounting holes are unplated `Ø3.2mm`.
- **2-Layer Auto-Router & Design Rule Check (DRC)**
  - `0.50mm` grid Dijkstra router with `0.30mm` trace width, `0.20mm` clearance, and `0.60mm / 1.10mm` vias. Vias keep that clearance to pads, traces, and other vias, and copper stays inside the real outline (including the UNO notch).
  - DRC checks out-of-bounds parts, footprint overlaps, pad clearance, unrouted nets (dashed airwires), trace and via shorts, and copper past the board edge. Undo and redo cover placement and wiring. If the check fails, the download still saves a zip so a teacher can look, and the app says not to order.
  - Silkscreen text is at least `1.0mm` tall with a `0.16mm` stroke, kept off the pads, which is what a standard JLCPCB legend can print.
- **Bilingual Interface (`繁體中文` / `English`)**
  - Toggle between Traditional Chinese and English anytime, or link directly with `?lang=en`.
  - URL parameters for classroom templates: `?tpl=led`, `?tpl=header`, `?tpl=ubit`, `?tpl=uno`, `?tpl=blank`, and `?mode=flat`.

---

## Running Locally & Testing

No build step or server required — open `index.html` directly in any modern browser, or serve the folder statically:

```bash
# Run engine & Gerber export test suite
node test-pcb.js
```

---

## 課堂簡介（繁體中文）

**TinkerPCB** 專為中小學 STEM 課堂而設，讓學生在一節課內完成人生第一塊真正可以落廠生產的雙層印刷電路板（PCB）：

1. **拖圖上板**：內置 15 款常用直插（THT）教學零件（5mm LED、四色環軸向電阻、GL5528 光敏電阻、6×6 輕觸按鈕、SS-12D00 撥動開關、可調電阻、電容、12mm 蜂鳴器、CR2032 電池座、G·V·S 舵機／感測器三針座、排針及 M3 螺絲孔），全部採用真實手焊腳距、方盤極性標示與防呆絲印。
2. **點兩個腳接線**：內置雙層自動走線引擎（線寬 `0.30mm`、間距 `0.20mm`、過孔鑽孔 `0.60mm`）。過孔會避開其他網路的焊盤和銅線，走線亦會留在真實板框之內（包括 UNO 缺角）。
3. **立體與平面檢視**：支援 Three.js WebGL 立體預覽，可順滑旋轉並翻到板底檢視底層銅線；無 WebGL 時，後備畫面也可以翻過去看底層。平板可用雙指縮放。
4. **micro:bit 手焊引出與 Arduino UNO Shield**：
   - **micro:bit**：21 個有效訊號以交錯直插焊盤引出，方便手焊。外殼尺寸參考 `4UCON 17809`（`56.8 × 8.8mm`）。這不是該插座 `1.27mm`、80 腳的原廠焊盤，不能把原廠母座直接焊上去。
   - **Arduino UNO 插座**：自動將電路板外框轉換為官方 R3 Shield 尺寸與腳位。ICSP 腳名跟官方擴展板一致，四個安裝孔是不鍍孔的 `Ø3.2mm`。
5. **一鍵匯出製板檔**：直接下載包含頂底銅層、阻焊層、絲印層、板邊及鑽孔檔的 `.zip`。絲印字高至少 `1.0mm`、線寬 `0.16mm`，並避開焊盤。檢查未過時仍可下載給老師查看，但畫面會寫明不要落單。上傳前請用板廠預覽再確認一次。

---

## Author & License

Designed and built by **Cloof Siu (蕭振平)** · [cv.cloofsiu.com](https://cv.cloofsiu.com) · [Instagram @cloofsiu](https://www.instagram.com/cloofsiu/) · [GitHub @cloofsiu](https://github.com/cloofsiu)

Released under the [MIT License](LICENSE).
