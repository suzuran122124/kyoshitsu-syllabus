"use strict";

const days = ["月", "火", "水", "木", "金", "土"];
const modeNames = { classes: "教室から授業を探す", vacancy: "空き教室を探す" };
const master = window.ROOMS ?? { buildings: [] };
const loadedSyllabus = window.SYLLABUS;
const syllabus = loadedSyllabus?.year === 2026 && loadedSyllabus.campus === "ichigaya"
  && Array.isArray(loadedSyllabus.classes) && loadedSyllabus.classes.length > 0 ? loadedSyllabus : null;
const official = "https://syllabus.hosei.ac.jp/web/show.php?nendo=2026&t_mode=pc";
const main = document.querySelector("#main");
const breadcrumbs = document.querySelector("#breadcrumbs");
const dialog = document.querySelector("#room-dialog");
const rooms = new Map();
const scheduled = new Map();
const uncertain = new Set((syllabus?.uncertainBookings ?? []).map(([room, slot]) => room + ":" + slot));

for (const building of master.buildings) {
  for (const floor of building.floors) {
    for (const room of floor.rooms) rooms.set(room.id, { room, floor, building });
  }
}
for (const lesson of syllabus?.classes ?? []) {
  const key = lesson.room + ":" + lesson.slot;
  if (!scheduled.has(key)) scheduled.set(key, []);
  scheduled.get(key).push(lesson);
}

const html = value => String(value ?? "").replace(/[&<>"']/g, character =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const floorLabel = floor => floor < 0 ? "地下" + Math.abs(floor) + "階" : floor + "階";
const slotLabel = slot => days[Number(slot[0])] + "曜日 " + slot[1] + "限";
const campusPath = "/ichigaya";
const pathFor = (mode, slot, building) =>
  [campusPath, mode, slot, building].filter(Boolean).join("/");
const link = (path, label, classes = "") =>
  '<a class="' + classes + '" href="#' + html(path) + '">' + html(label) + '</a>';
const slotLink = (slot, label) => '<a href="#' + pathFor("classes", slot) + '">' + html(label) + '</a>';

function route() {
  const parts = location.hash.slice(1).split("/").filter(Boolean);
  if (parts[0] !== "ichigaya") return {};
  const mode = Object.hasOwn(modeNames, parts[1]) ? parts[1] : "";
  const slot = mode && /^[0-5][1-6]$/.test(parts[2]) ? parts[2] : "";
  const building = mode === "classes" && slot
    ? master.buildings.find(item => item.id === parts[3]) : null;
  return { campus: true, mode, slot, building };
}

function crumbs(view) {
  const items = [["ホーム", "/"]];
  if (view.campus) items.push(["市ヶ谷キャンパス", campusPath]);
  if (view.mode) items.push([modeNames[view.mode], pathFor(view.mode)]);
  if (view.building) {
    items.push(["校舎選択", pathFor(view.mode, view.slot)]);
    items.push([view.building.name, pathFor(view.mode, view.slot, view.building.id)]);
  }
  breadcrumbs.innerHTML = items.map(([label, path], index) =>
    index === items.length - 1 ? '<span aria-current="page">' + html(label) + '</span>' : link(path, label)
  ).join('<span aria-hidden="true">›</span>');
}

function scheduleGrid(view) {
  const header = days.map(day => '<th scope="col">' + day + '</th>').join("");
  const rows = Array.from({ length: 6 }, (_, index) => {
    const period = index + 1;
    const cells = days.map((day, dayIndex) => {
      const slot = String(dayIndex) + period;
      const selected = slot === view.slot;
      return '<td><button class="slot-button" type="button" data-slot="' + slot
        + '" aria-pressed="' + selected + '" aria-label="' + day + '曜日 ' + period
        + '限">' + (selected ? "選択中" : "選択") + '</button></td>';
    }).join("");
    return '<tr><th scope="row">' + period + '限</th>' + cells + '</tr>';
  }).join("");
  return '<table class="schedule" aria-label="曜日と時限の選択"><thead><tr><th scope="col">時限</th>'
    + header + '</tr></thead><tbody>' + rows + '</tbody></table>';
}

function campusPage() {
  return '<h1>キャンパスを選択してください</h1><p class="lead">教室の空き状況と授業情報を検索できます。</p>'
    + '<div class="campus-list">' + link(campusPath, "市ヶ谷キャンパス", "button primary")
    + '<button class="button" disabled>多摩キャンパス（準備中）</button>'
    + '<button class="button" disabled>小金井キャンパス（準備中）</button></div>';
}

function functionsPage() {
  return '<h1>市ヶ谷キャンパス</h1><p class="lead">利用する機能を選択してください。</p><div class="function-grid"><div>'
    + link(pathFor("classes"), modeNames.classes, "button primary")
    + '<p>校舎・階・教室を選び、その時間の授業を確認できます。</p></div><div>'
    + link(pathFor("vacancy"), modeNames.vacancy, "button primary")
    + '<p>曜日・時限を指定して、授業予定の記載がない教室を探せます。</p></div></div>';
}

function buildingCards(slot) {
  const cards = master.buildings.map(building =>
    '<a class="building-card" href="#' + pathFor("classes", slot, building.id) + '"><img src="'
    + html(building.photo) + '" alt=""><span>' + html(building.name) + '（'
    + html(building.id) + '）</span></a>').join("");
  return '<section id="results" class="result-section"><h2>校舎を選択してください</h2>'
    + '<p class="lead">' + slotLabel(slot) + ' ｜ 市ヶ谷キャンパス</p>'
    + '<div class="building-grid">' + cards + '</div></section>';
}

function roomStatus(room, slot) {
  if (room.kind === "special") return "excluded";
  const key = room.id + ":" + slot;
  if (scheduled.has(key)) return "scheduled";
  if (room.kind !== "general" || uncertain.has(key) || !syllabus?.canEstimateVacancy) return "unknown";
  return "unlisted";
}

function roomButton(room) {
  return '<button type="button" class="button" data-room="' + html(room.id) + '">' + html(room.id) + '</button>';
}

function vacancyResults(slot) {
  const heading = '<section id="results" class="result-section"><h2>' + slotLabel(slot) + 'の空き教室候補</h2>';
  if (!syllabus?.canEstimateVacancy) {
    return heading + '<p class="notice">利用できるデータがないため、空き教室は判定できません。</p></section>';
  }
  const groups = master.buildings.map(building => {
    const candidates = building.floors.flatMap(floor => floor.rooms)
      .filter(room => roomStatus(room, slot) === "unlisted");
    return '<section class="room-group"><h3>' + html(building.name) + '</h3>'
      + (candidates.length ? '<div class="room-links">' + candidates.map(roomButton).join("") + '</div>'
        : '<p class="legend">この時限の候補はありません。</p>') + '</section>';
  });
  const sourceNote = syllabus.sourceType === "excel"
    ? "添付Excelに基づく暫定判定です。Excelで授業の記載を教室・時限に対応づけられたデータを反映しています。"
    : "確認済みのシラバスに基づく候補です。";
  const uncertainty = syllabus.unresolvedCount ? " 教室を特定できない記載が含まれています。" : "";
  const outside = syllabus.outOfScopeMappedCount ? " 指定範囲外の学部・研究科等にも、この5校舎を使用する記載があります。" : "";
  return heading + '<p class="notice">' + sourceNote + uncertainty + outside + '</p><div class="room-groups">'
    + groups.join("") + '</div></section>';
}

function floorMap(floor, interactive, selectedId) {
  const shapes = floor.rooms.map(room => {
    const classes = ["room-area", room.kind === "special" ? "special" : "",
      room.id === selectedId ? "selected" : ""].join(" ");
    const action = interactive
      ? ' data-room="' + html(room.id) + '" tabindex="0" role="button" aria-label="' + html(room.id) + ' 教室"' : "";
    return '<path class="' + classes + '" d="' + html(room.path)
      + '" vector-effect="non-scaling-stroke"' + action + '></path>';
  }).join("");
  const label = html(floorLabel(floor.level)) + 'のフロアマップ';
  return '<svg class="floor-map" viewBox="0 0 ' + floor.width + ' ' + floor.height
    + '" aria-label="' + label + '"' + (interactive ? ' role="group"' : ' role="img"')
    + ' xmlns="http://www.w3.org/2000/svg"><image href="' + html(floor.image)
    + '" width="' + floor.width + '" height="' + floor.height + '"></image>' + shapes + '</svg>';
}

function buildingPage(view) {
  const { building, slot } = view;
  const nav = building.floors.map(floor => '<a class="button" href="#' + pathFor("classes", slot, building.id)
    + '/floor-' + floor.level + '" data-floor="' + floor.level + '">' + floorLabel(floor.level) + '</a>').join("");
  const maps = building.floors.map(floor =>
    '<section id="floor-' + floor.level + '" class="floor-card" tabindex="-1"><h2>'
    + floorLabel(floor.level) + '</h2>' + floorMap(floor, true)
    + (floor.rooms.length ? '<div class="room-links" aria-label="教室を選択">' + floor.rooms.map(roomButton).join("") + '</div>' : '')
    + '</section>').join("");
  return '<h1>' + html(building.name) + '</h1><p class="lead">' + slotLabel(slot)
    + ' ｜ フロアマップから教室を選んでください。</p>'
    + '<nav class="floor-nav" aria-label="階へ移動">' + nav + '</nav>'
    + '<p class="legend">グレーを重ねた教室は専用教室です。</p>' + maps
    + '<span class="back-link">' + slotLink(slot, "校舎選択に戻る") + '</span>';
}

function selectedResults(view) {
  if (!view.slot) return "";
  return view.mode === "classes" ? buildingCards(view.slot) : vacancyResults(view.slot);
}

function render(view, previous) {
  crumbs(view);
  if (!view.campus) main.innerHTML = campusPage();
  else if (!view.mode) main.innerHTML = functionsPage();
  else if (view.building) main.innerHTML = buildingPage(view);
  else {
    const intro = view.mode === "classes" ? "授業を確認したい曜日・時限を選択してください。" : "曜日と時限を選択してください。";
    main.innerHTML = '<h1>' + modeNames[view.mode] + '</h1><p class="lead">' + intro + '</p>'
      + scheduleGrid(view) + '<div id="result-area">' + selectedResults(view) + '</div>';
  }
  const floorHash = /\/floor-(-?\d+)$/.exec(location.hash);
  const floor = view.building && floorHash && document.getElementById("floor-" + floorHash[1]);
  if (floor) {
    floor.focus({ preventScroll: true });
    floor.scrollIntoView();
  } else if (previous) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

function lessonCard(lesson) {
  const meta = [
    ["学部・研究科等", lesson.departments.join(" / ")],
    ["授業コード", lesson.code],
    ["開講学期", lesson.term],
  ].filter(([, value]) => value).map(([key, value]) =>
    '<div><dt>' + html(key) + '</dt><dd>' + html(value) + '</dd></div>').join("");
  const source = lesson.url || official;
  return '<article class="class-card"><h3>' + html(lesson.title) + '</h3>'
    + (lesson.subtitle ? '<p class="class-subtitle">' + html(lesson.subtitle) + '</p>' : '')
    + (lesson.teacher ? '<p class="class-teachers">' + html(lesson.teacher) + '</p>' : '')
    + '<dl class="class-meta">' + meta + '</dl><a href="' + html(source)
    + '" target="_blank" rel="noopener">' + (lesson.url ? "公式シラバスで科目を開く" : "2026年度公式シラバスで検索") + '</a></article>';
}

let dialogTrigger;
function openRoom(id, view, trigger) {
  const entry = rooms.get(id);
  if (!entry || !view.slot) return;
  const { room, floor, building } = entry;
  const vacancy = view.mode === "vacancy";
  const lessons = scheduled.get(id + ":" + view.slot) ?? [];
  const excelNote = syllabus?.sourceType === "excel"
    ? '<p class="notice">添付Excel・公式原本未照合。「…」は提供資料内の省略表記です。</p>' : '';
  let panel = "";
  if (!vacancy) {
    const empty = uncertain.has(id + ":" + view.slot) ? "資料に複数の教室があり、この教室への割り当てを確認できません。" : syllabus
      ? "この曜日・時限に対応する授業情報は、取り込み済みの資料にありません。"
      : "授業データを読み込めません。";
    panel = '<section class="class-panel" aria-label="授業情報">' + excelNote
      + (lessons.length ? lessons.map(lessonCard).join("") : '<p>' + empty
        + '</p><p><a target="_blank" rel="noopener" href="' + official + '">2026年度公式シラバス</a></p>') + '</section>';
  }
  dialog.innerHTML = '<div class="dialog-header"><div><h2 id="dialog-title">' + html(room.id)
    + ' 教室</h2><p>' + html(building.name) + ' ｜ ' + floorLabel(floor.level)
    + ' ｜ <span class="slot-text">' + slotLabel(view.slot) + '</span></p></div><button type="button" class="button close-button" autofocus>閉じる</button></div>'
    + '<div class="dialog-body' + (vacancy ? '' : ' dialog-grid') + '"><div>' + floorMap(floor, false, id)
    + (vacancy ? '<p class="legend">この時限の空き候補（' + (syllabus.sourceType === "excel" ? "添付Excelに基づく暫定判定" : "確認済みシラバス") + '）</p>' : '')
    + (room.kind === "special" ? '<p class="legend">専用教室（空き検索の対象外）</p>' : '')
    + (room.kind === "review" ? '<p class="legend">教室の利用区分を確認中です。</p>' : '')
    + '</div>' + panel + '</div>';
  dialogTrigger = trigger;
  dialog.showModal();
  dialog.scrollTop = 0;
}

let view = route();
render(view);
document.querySelector("#updated").textContent = syllabus?.sourceType === "excel"
  ? "最終公式データ取得日時　未取得 ｜ 添付Excel取込　" + new Date(syllabus.importedAt).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })
  : "最終公式データ取得日時　" + (syllabus?.retrievedAt || "未取得");

main.addEventListener("click", event => {
  const slot = event.target.closest("[data-slot]");
  if (slot) location.hash = pathFor(view.mode, slot.dataset.slot);
  const room = event.target.closest("[data-room]");
  if (room) openRoom(room.dataset.room, view, room);
});
main.addEventListener("keydown", event => {
  if ((event.key === "Enter" || event.key === " ") && event.target.matches("path[data-room]")) {
    event.preventDefault();
    openRoom(event.target.dataset.room, view, event.target);
  }
});
dialog.addEventListener("click", event => {
  if (event.target.closest(".close-button")) dialog.close();
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
dialog.addEventListener("close", () => dialogTrigger?.focus({ preventScroll: true }));
window.addEventListener("hashchange", () => {
  const previous = view;
  view = route();
  if (dialog.open) dialog.close();
  if (view.mode && view.mode === previous.mode && !view.building && !previous.building) {
    for (const button of main.querySelectorAll("[data-slot]")) {
      const selected = button.dataset.slot === view.slot;
      button.setAttribute("aria-pressed", selected);
      button.textContent = selected ? "選択中" : "選択";
    }
    document.querySelector("#result-area").innerHTML = selectedResults(view);
    if (view.slot && !previous.slot) document.querySelector("#results").scrollIntoView({ block: "nearest" });
    return;
  }
  if (view.building && previous.building === view.building && view.slot === previous.slot) {
    const floorHash = /\/floor-(-?\d+)$/.exec(location.hash);
    const floor = floorHash && document.getElementById("floor-" + floorHash[1]);
    if (floor) {
      floor.focus({ preventScroll: true });
      floor.scrollIntoView();
      return;
    }
  }
  render(view, previous);
});
