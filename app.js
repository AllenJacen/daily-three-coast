"use strict";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  dlg = $("dialog"),
  key = "coast.study.v1",
  cats = ["职场", "教学", "生活"];
const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const paths = [
  "M12 6Q7 3 2 4V19Q7 18 12 21Q17 18 22 19V4Q17 3 12 6V21",
  "M4 3H20V21L12 16L4 21Z",
  "M13 4H3V21H20V12M8 16L9 12L19 2L22 5L12 15Z",
  "M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M3 21C3 11 21 11 21 21",
  "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18",
];
const icon = (n, on = false) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[n]}" fill="${on ? "currentColor" : "none"}"/></svg>`;
const btn = (a, t, c = "") =>
  `<button class="${c}" data-act="${esc(a)}">${t}</button>`;
const art = (n) =>
  `<div class="art" style="--x:${(n % 2) * 100}%;--y:${[0, 50, 100][Math.floor(n / 2)]}%"></div>`;
const date = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const prev = (d) => date(new Date(+new Date(d + "T12:00:00") - 86400000));
let base,
  db = {},
  s,
  day,
  tab = 0,
  i = 0,
  filter = "全部",
  level = "",
  q = "",
  when = "",
  detail = "",
  timer,
  busy = false,
  offline = false,
  notice = "",
  mode = "";
function toast(t) {
  $("aside").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("aside").textContent = ""), 3200);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(s));
  } catch {
    alert("未能保存。请先在「我的」导出记录，检查可用空间。");
  }
}
function index() {
  db = Object.create(null);
  for (const w of [...s.extra, ...base]) db[w.word] = w;
}
const historyIDs = () =>
  Object.keys(s.days)
    .sort()
    .reverse()
    .flatMap((d) => s.days[d]);
const pool = () => historyIDs().filter((id) => s.seen[id]);
function issue() {
  day = date();
  i = 0;
  index();
  if (!s.days[day]) {
    const used = new Set(historyIDs()),
      extra = s.extra.map((w) => w.word).filter((id) => !used.has(id)),
      initial = base.map((w) => w.word).filter((id) => !used.has(id));
    const next = [
      ...new Set([
        ...initial.slice(0, used.size ? 2 : 3),
        ...extra,
        ...initial,
      ]),
    ].slice(0, 3);
    if (next.length === 3) {
      s.days[day] = next;
      const last = {};
      for (const d of Object.keys(s.review).sort())
        for (const id of s.review[d]) last[id] = d;
      s.review[day] = [...used]
        .filter((id) => s.seen[id])
        .sort(
          (a, b) =>
            Number(!!s.known[a]) - Number(!!s.known[b]) ||
            (last[a] || "").localeCompare(last[b] || ""),
        )
        .slice(0, 2);
      save();
    }
  }
}
function show(html) {
  dlg.innerHTML = btn("close", "关闭 ×") + html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function title(t, right = "") {
  return `<header><h1>${t}</h1>${right}</header>`;
}
function card(id, full) {
  const w = db[id],
    n =
      { clarify: 0, feedback: 1, equation: 2 }[id] ??
      [4, 3, 5][cats.indexOf(w.scene)];
  const fav = `<button class="icon" aria-label="收藏" data-act="fav:${id}">${icon(1, s.fav[id])}</button>`;
  const heading = full ? title(icon(0, true) + " 今日三词", fav) + art(n) : "";
  return (
    heading +
    `<div class="row"><span class="word" style="font-size:min(${Math.min(14, 80 / id.length)}vw,${Math.min(64, 400 / id.length)}px)">${esc(id)}</span>${full ? btn("pick", i + 1 + " / 3 ﹀", "picker") : fav}</div>
<div class="row"><span>${esc(w.britishIPA)}<button class="voice" data-act="voice:${id}" aria-label="发音">${icon(4)}</button></span><span><span class="badge">${esc(w.level)}</span> <span class="badge">${esc(w.scene)}</span></span></div>
<h2><i>${esc(w.partOfSpeech)}</i>　${esc(w.meaning)}</h2><div class="muted">${esc(w.definition)}</div><hr>
${w.examples.map((e) => '<div class="example">' + esc(e.english).replace(new RegExp("\\b" + id + "\\b", "ig"), "<strong>$&</strong>") + "</div><small>" + esc(e.chinese) + "</small>").join("")}
<hr><small><b>搭配</b>　${w.collocations.map(esc).join(" · ")}</small>
${btn("known:" + id, s.known[id] ? "已掌握 ✓" : "标记已掌握　✓", "primary" + (s.known[id] ? " quiet" : ""))}`
  );
}
function today() {
  const ids = s.days[day];
  if (!ids)
    return (
      title("今日三词") +
      art(4) +
      "<h2>新词暂时不足三个</h2>" +
      btn("sync", "更新词库", "primary") +
      btn("tab:1", "复习旧词", "primary quiet")
    );
  if (!s.seen[ids[i]]) {
    s.seen[ids[i]] = true;
    save();
  }
  return (
    card(ids[i], true) +
    '<div class="row review"><small>◷ 往期回顾</small>' +
    ((s.review[day] || []).map((id) => btn("detail:" + id, id)).join("") ||
      "<small>明天来回顾今天的词</small>") +
    "</div>"
  );
}
const row = (id) =>
  btn(
    "detail:" + id,
    `<span><h3>${esc(id)} ${s.fav[id] ? "⚑" : ""}</h3><small>${esc(db[id].meaning)}</small></span><small>${s.known[id] ? "✓ " : ""}${db[id].scene} ›</small>`,
    "line",
  );
function groups() {
  return (
    Object.keys(s.days)
      .sort()
      .reverse()
      .map((d) => {
        if (when && when !== d) return "";
        const list = s.days[d].filter(
          (id) =>
            (filter === "全部" ||
              filter === db[id].scene ||
              (filter === "收藏" && s.fav[id]) ||
              (filter === "掌握" && s.known[id])) &&
            (!level || level === db[id].level) &&
            (id + " " + db[id].meaning).toLowerCase().includes(q),
        );
        return list.length
          ? `<details open><summary>${d} · ${list.length} 词</summary>${list.map(row).join("")}</details>`
          : "";
      })
      .join("") || "<p>没有符合条件的词。</p>"
  );
}
function book() {
  return (
    title("复习手册", btn("tab:1", "重置")) +
    `<input id="search" type="search" placeholder="搜索英文或中文释义" value="${esc(q)}"><div class="chips">${["全部", ...cats, "收藏", "掌握"].map((t) => btn("filter:" + t, t, t === filter ? "on" : "")).join("")}</div><div class="row"><select id="level">${["", "四六级", "雅思 6–7"].map((t) => '<option value="' + t + '" ' + (level === t ? "selected" : "") + ">" + (t || "全部难度") + "</option>").join("")}</select><input aria-label="学习日期" id="when" type="date" value="${when}"></div><section>${groups()}</section>`
  );
}
function wrong() {
  const m = new Map();
  for (const k of Object.keys(s.tests).sort()) {
    const t = s.tests[k];
    if (t.ok)
      t.ids.forEach((id, j) => (t.ok[j] ? m.delete(id) : m.set(id, t.a[j])));
  }
  return m;
}
const shuffle = (a) => {
  for (let j = a.length - 1; j > 0; j--) {
    let k = Math.floor(Math.random() * (j + 1));
    [a[j], a[k]] = [a[k], a[j]];
  }
  return a;
};
function quiz() {
  const t = s.tests[day],
    count = pool().length;
  let html = title("周三小测", btn("history", "小测记录"));
  if (t?.ok) return html + report(t);
  if (t) {
    const j = t.j;
    return (
      html +
      `<hr><div class="row">${j < 5 ? "英译中" : "中译英"}<span>${j + 1} / 10</span></div><h2 class="quiz">${esc(j < 5 ? t.ids[j] : db[t.ids[j]].meaning)}</h2><input id="answer" placeholder="写下答案" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="120" value="${esc(t.a[j])}"><div class="row">${j ? btn("question:" + (j - 1), "‹ 上一题") : ""}<span class="spacer"></span>${j < 9 ? btn("question:" + (j + 1), "下一题 ›") : ""}</div><div class="chips">${t.ids.map((_, k) => btn("question:" + k, k + 1 + (t.a[k] ? " •" : ""), j === k ? "on" : "")).join("")}</div>${btn("submit", "确认交卷", "primary")}<p class="muted">自动保存到今天结束，交卷后显示答案。</p>`
    );
  }
  return (
    html +
    art(4) +
    `<div class="center"><h2>${new Date().getDay() === 3 ? "今天是小测日" : "每周三开放"}</h2>英译中 5 题 · 中译英 5 题<p>已读 ${count} 词${count < 10 ? "，还差 " + (10 - count) + " 个" : ""}</p></div>` +
    (count >= 10 && new Date().getDay() === 3
      ? btn("begin", "开始小测", "primary")
      : btn("tab:0", "回到今日", "primary quiet")) +
    btn("mistakes", "错题本 · " + wrong().size + " ›", "line")
  );
}
function report(t) {
  return (
    "<h2>答对 " +
    t.ok.filter(Boolean).length +
    " / 10</h2>" +
    t.ids
      .map(
        (id, j) =>
          row(id) +
          '<small class="' +
          (t.ok[j] ? "" : "wrong") +
          '">' +
          (t.ok[j] ? "✓ " : "✗ ") +
          esc(t.a[j] || "未答") +
          "</small>",
      )
      .join("")
  );
}

function profile() {
  const ids = pool(),
    days = Object.keys(s.days).filter((d) =>
      s.days[d].some((id) => s.seen[id]),
    );
  let d = days.includes(day) ? day : prev(day),
    n = 0;
  while (days.includes(d)) {
    n++;
    d = prev(d);
  }
  const left = Object.keys(db).length - historyIDs().length;
  return (
    title("我的", btn("help", "安装说明")) +
    art(5) +
    `<div class="row"><h2>已读 ${ids.length} 词</h2><h2>连续 ${n} 天</h2></div>
<small>${offline ? "✓ 已可离线使用" : "正在检查离线缓存"} · 记录仅存本机</small>
${btn("calendar", "学习日历　›", "line") + btn("filter:收藏", "我的收藏　›", "line") + btn("mistakes", "错题本　" + wrong().size + " ›", "line") + btn("history", "小测记录　›", "line")}
<h2>词汇分布</h2>${[...cats, "四六级", "雅思 6–7"]
      .map((t) => {
        let k = ids.filter((id) =>
          [db[id].scene, db[id].level].includes(t),
        ).length;
        return btn(
          (cats.includes(t) ? "filter:" : "level:") + t,
          t +
            '<progress value="' +
            k +
            '" max="' +
            (ids.length || 1) +
            '"></progress>' +
            k +
            " ›",
          "line",
        );
      })
      .join("")}
<h2>词库 · ${Object.keys(db).length} 词</h2><p>剩余 ${left} 词，可学 ${Math.floor(left / 3)} 天</p>
<small id="status">${esc(notice || s.status || "初次更新约 31 MB，建议使用 Wi-Fi。")}</small>
${btn("sync", busy ? "正在更新…" : "更新四六级词库", "primary") + btn("auto", "每周自动检查更新　" + (s.auto ? "已开启" : "已关闭"), "line")}
<small>浏览器可能使用移动数据。新增例句和分类经自动筛选，可能有误。<a href="https://github.com/KyleBing/english-vocabulary" rel="noreferrer">词库来源</a></small>
<h2>学习记录</h2><small>清除网站数据或更换设备前，请先将备份存入“文件”。</small>
${btn("export", "导出学习备份", "line") + btn("import", "恢复备份或导入原生记录", "line")}<input hidden type="file" id="file" accept=".json,application/json">`
  );
}
function render() {
  main.innerHTML = [today, book, quiz, profile][tab]();
  $("nav").innerHTML = ["今日", "手册", "小测", "我的"]
    .map((t, j) =>
      btn(
        "tab:" + j,
        icon(j, j === tab && j === 0) + t,
        j === tab ? "active" : "",
      ),
    )
    .join("");
}
function go(j) {
  dlg.close();
  tab = j;
  q = level = when = "";
  filter = "全部";
  render();
  scrollTo(0, 0);
}
function dayCheck() {
  if (day === date()) return false;
  issue();
  go(0);
  return true;
}
const norm = (t) => t.trim().toLowerCase().replace(/\s+/g, " ");
function grade(a, w, english) {
  if (english) return norm(a) === w.word;
  const parts = (x) =>
    x
      .split(/[，,、；;。/]/)
      .map(norm)
      .filter(Boolean);
  return (
    !!parts(a).length && parts(a).every((x) => parts(w.meaning).includes(x))
  );
}
function speak(id) {
  if (!window.speechSynthesis) return toast("此浏览器无法朗读");
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(id);
  u.lang = "en-GB";
  u.rate = 0.82;
  u.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error))
      toast("请检查设备英语语音");
  };
  speechSynthesis.speak(u);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || dayCheck()) return;
  const [a, v] = b.dataset.act.split(":"),
    t = s.tests[day];
  switch (a) {
    case "tab":
      return go(+v);
    case "close":
      return dlg.close();
    case "pick":
      return show(
        "<h2>今日三词</h2>" +
          s.days[day]
            .map((id, j) =>
              btn("pickword:" + j, id + (s.seen[id] ? " ✓" : ""), "line"),
            )
            .join(""),
      );
    case "pickword":
      i = +v;
      return go(0);
    case "voice":
      return speak(v);
    case "detail":
      s.seen[v] = true;
      save();
      return show(card(v, false));
    case "known":
    case "fav":
      s[a][v] = !s[a][v];
      save();
      render();
      if (dlg.open) show(card(v, false));
      return;
    case "level":
    case "filter":
    case "date":
      go(1);
      if (a === "level") level = v;
      else if (a === "filter") filter = v;
      else when = v;
      return render();
    case "calendar":
      return show(
        "<h2>学习日历</h2>" +
          Object.keys(s.days)
            .sort()
            .reverse()
            .map((d) =>
              btn(
                "date:" + d,
                d +
                  "　" +
                  s.days[d].filter((id) => s.seen[id]).length +
                  " / 3 ›",
                "line",
              ),
            )
            .join(""),
      );
    case "begin": {
      if (t || new Date().getDay() !== 3 || pool().length < 10) return;
      const ids = shuffle(
        [...new Set([...wrong().keys(), ...shuffle(pool())])].slice(0, 10),
      );
      s.tests[day] = { ids, j: 0, a: Array(10).fill("") };
      save();
      return render();
    }
    case "question":
      if (!t.ok) {
        t.j = +v;
        save();
        render();
      }
      return;
    case "submit":
      if (
        !t.ok &&
        confirm(
          "已答 " + t.a.filter((x) => x.trim()).length + " 题，确认交卷？",
        )
      ) {
        t.ok = t.ids.map((id, j) => grade(t.a[j], db[id], j >= 5));
        save();
        render();
      }
      return;
    case "history":
      return show(
        "<h2>小测记录</h2>" +
          (Object.keys(s.tests)
            .sort()
            .reverse()
            .filter((d) => s.tests[d].ok)
            .map((d) =>
              btn(
                "report:" + d,
                d + "　" + s.tests[d].ok.filter(Boolean).length + " / 10 ›",
                "line",
              ),
            )
            .join("") || "暂无答卷"),
      );
    case "report":
      return show(report(s.tests[v]));
    case "mistakes":
      return show(
        "<h2>错题本</h2>" +
          ([...wrong()]
            .map(
              ([id, ans]) =>
                row(id) + "<small>上次作答　" + esc(ans || "未答") + "</small>",
            )
            .join("") || "暂无错题"),
      );
    case "auto":
      s.auto = !s.auto;
      save();
      render();
      if (s.auto) sync();
      return;
    case "sync":
      return sync(true);
    case "help":
      return show(
        "<h2>添加到 iPhone 主屏幕</h2><p>在 Safari 中打开本页，点分享 → 添加到主屏幕，若有“作为网页 App 打开”请开启。</p><p>从桌面图标进入，联网等到“我的”显示已可离线使用。请固定从桌面学习。Safari 和桌面版的记录可能分开，首次切换前可先导出备份。</p>",
      );
    case "export": {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(s)], { type: "application/json" }),
      );
      link.download = "今日三词-" + day + ".json";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      return;
    }
    case "import":
      if (busy) return toast("请等词库更新完成");
      return $("#file").click();
  }
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.id === "answer") {
    if (dayCheck()) return;
    const t = s.tests[day];
    t.a[t.j] = el.value;
    save();
  }
  if (el.id === "search") {
    q = el.value.trim().toLowerCase();
    $("section").innerHTML = groups();
  }
});
document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.id === "when" || el.id === "level") {
    if (el.id === "when") when = el.value;
    else level = el.value;
    $("section").innerHTML = groups();
  }
  if (el.id === "file" && el.files[0]) {
    try {
      const f = el.files[0];
      if (f.size > 3500000) throw Error();
      const data = restore(JSON.parse(await f.text()));
      if (confirm("用备份替换本机学习记录？建议先导出当前记录。")) {
        localStorage.setItem(key, JSON.stringify(data));
        s = data;
        issue();
        go(0);
        toast("已恢复学习记录");
      }
    } catch {
      toast("备份无效或空间不足，未导入");
    }
    el.value = "";
  }
});
let start;
main.ontouchstart = (e) => (start = e.touches[0]);
main.ontouchend = (e) => {
  if (!start || tab || dlg.open || !s.days[day]) return;
  const end = e.changedTouches[0],
    dx = end.clientX - start.clientX;
  if (
    Math.abs(dx) > 60 &&
    Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5
  ) {
    i = (i + (dx < 0 ? 1 : 2) + 3) % 3;
    go(0);
  }
  start = null;
};
function valid(w) {
  const str = (x) => typeof x === "string" && x.length > 0 && x.length < 512;
  return (
    w &&
    str(w.word) &&
    /^[a-z]{2,24}$/.test(w.word) &&
    !Object.hasOwn(Object.prototype, w.word) &&
    cats.includes(w.scene) &&
    [w.meaning, w.definition, w.britishIPA, w.level, w.partOfSpeech].every(
      str,
    ) &&
    Array.isArray(w.examples) &&
    w.examples.length >= 2 &&
    w.examples.every((e) => str(e.english) && str(e.chinese)) &&
    Array.isArray(w.collocations) &&
    w.collocations.length &&
    w.collocations.every(str)
  );
}
function empty() {
  return {
    version: 1,
    extra: [],
    days: {},
    review: {},
    seen: {},
    known: {},
    fav: {},
    tests: {},
    auto: false,
  };
}
function restore(data) {
  if (data.cards && data.papers) {
    const b = empty();
    for (const c of data.cards) {
      const w = c.word,
        id = w.word;
      (b.days[c.addedOn] ??= []).push(id);
      b.known[id] = c.mastered;
      b.fav[id] = c.favorite;
      b.seen[id] = data.seen.includes(id);
      if (!base.some((v) => v.word === id)) b.extra.push(w);
    }
    for (const t of data.papers)
      b.tests[t.id] = { ids: t.ids, ok: t.verdict, a: t.answers, j: 0 };
    data = b;
  }
  if (data.version !== 1 || !data.extra.every(valid)) throw Error();
  const all = new Set([...base, ...data.extra].map((w) => w.word)),
    used = new Set();
  const dateOK = (d) =>
    /^\d{4}-\d\d-\d\d$/.test(d) && date(new Date(d + "T12:00:00")) === d;
  for (const [d, ids] of Object.entries(data.days)) {
    if (!dateOK(d) || !Array.isArray(ids) || ids.length !== 3) throw Error();
    for (const id of ids) {
      if (!all.has(id) || used.has(id)) throw Error();
      used.add(id);
    }
  }
  for (const [d, ids] of Object.entries(data.review))
    if (!dateOK(d) || !ids.every((id) => used.has(id))) throw Error();
  for (const k of ["seen", "known", "fav"])
    if (!data[k] || typeof data[k] !== "object") throw Error();
  for (const [d, t] of Object.entries(data.tests))
    if (
      !dateOK(d) ||
      t.ids.length !== 10 ||
      !t.ids.every((id) => used.has(id)) ||
      !Number.isInteger(t.j) ||
      t.j < 0 ||
      t.j > 9 ||
      t.a.length !== 10 ||
      !t.a.every((a) => typeof a === "string") ||
      (t.ok && (!Array.isArray(t.ok) || t.ok.length !== 10))
    )
      throw Error();
  return data;
}

function parse(text) {
  const out = new Map();
  for (const line of text.split("\n")) {
    if (!line || line.length > 65536) continue;
    try {
      const obj = JSON.parse(line),
        id = obj.headWord,
        c = obj.content.word.content,
        t = c.trans[0];
      if (
        !/^[a-z]{3,19}$/.test(id) ||
        out.has(id) ||
        !t.tranOther ||
        t.tranOther.length > 145 ||
        !t.pos ||
        t.tranCn.length > 48 ||
        !c.ukphone ||
        c.ukphone.includes(";")
      )
        continue;
      const has = new RegExp("\\b" + id + "\\b", "i");
      const collocations = c.phrase.phrases
        .map((p) => p.pContent)
        .filter((p) => p.length <= 38 && p.split(" ").includes(id))
        .slice(0, 2);
      if (!collocations.length) continue;
      const examples = [];
      for (const { sContent: e, sCn: z } of c.sentence.sentences) {
        if (
          !e ||
          !z ||
          !has.test(e) ||
          e.length > 115 ||
          z.length > 62 ||
          /[<>]|\.{3}/.test(e + z) ||
          examples.some((v) => v.english === e)
        )
          continue;
        if (
          !/\b(i|my|he|she|his|her|us|we|you|our|your|me|class|school|students?|teachers?|home|family|money|office|morning|children|parents?|house|food|room|books?|friends?|bus|train|street|teacher|day|week|garden|library|lessons?|study|shopping|dinner|school|bed|walk|today|kitchen|breakfast|coffee|car|phone|work)\b/i.test(
            e,
          )
        )
          continue;
        examples.push({ english: e, chinese: z });
        if (examples.length === 2) break;
      }
      const context = examples.map((e) => e.english).join(" ");
      const scene =
        /\b(school|students?|class|classroom|lesson|teacher|homework|books?|teach|learn|college|university|maths?|education|exam|test|study|library|research|english|training|children|question|reading|writing)\b/i.test(
          context,
        )
          ? "教学"
          : /\b(work|office|working|boss|companies|company|staff|job|salary|team|interview|business|project|manager|meeting|client|customer|employees?|career|report)\b/i.test(
                context,
              )
            ? "职场"
            : "生活";
      const w = {
        word: id,
        meaning: t.tranCn.replaceAll(" ", ""),
        definition: t.tranOther,
        partOfSpeech: t.pos + ".",
        britishIPA:
          "/" + c.ukphone.replaceAll("'", "ˈ").replaceAll(":", "ː") + "/",
        level: "四六级",
        examples,
        collocations,
        scene,
      };
      if (valid(w)) out.set(id, w);
    } catch {}
  }
  if (!out.size) throw Error();
  return [...out.values()];
}
async function sync(manual = false) {
  if (
    busy ||
    (!manual &&
      (!s.auto ||
        Date.now() - (s.last || 0) < 604800000 ||
        navigator.onLine === false))
  )
    return;
  if (
    manual &&
    !s.last &&
    !confirm("首次下载约 31 MB，建议使用 Wi-Fi。现在更新吗？")
  )
    return;
  busy = true;
  let success = 0,
    count = 0;
  for (const level of ["四级", "六级"]) {
    notice = "正在更新" + level + "…";
    if ($("#status")) $("#status").textContent = notice;
    const ctl = new AbortController(),
      timer = setTimeout(() => ctl.abort(), 50000);
    try {
      const res = await fetch(
        "https://raw.githubusercontent.com/KyleBing/english-vocabulary/master/full_line_jsonl/full/正序/" +
          level +
          ".jsonl",
        {
          signal: ctl.signal,
          credentials: "omit",
          referrerPolicy: "no-referrer",
        },
      );
      if (!res.ok || +res.headers.get("content-length") > 33554432)
        throw Error();
      const data = await res.text();
      if (data.length > 33554432) throw Error();
      const words = shuffle(parse(data).filter((w) => !db[w.word]));
      const newState = { ...s, extra: [...s.extra, ...words] };
      localStorage.setItem(key, JSON.stringify(newState));
      s = newState;
      index();
      count += words.length;
      success++;
    } catch {
    } finally {
      clearTimeout(timer);
    }
  }
  busy = false;
  notice = success
    ? (success === 1 ? "部分更新成功，" : "更新完成，") +
      "新增 " +
      count +
      " 词"
    : "无法更新，已保留本地词库。请稍后重试。";
  if (success === 2) s.last = Date.now();
  s.status = day + " · " + notice;
  save();
  if (!s.days[day]) issue();
  if (tab === 3 || tab === 0) render();
  toast(notice);
}
async function init() {
  const r = await fetch("./words.json");
  if (!r.ok) throw Error();
  base = (await r.json()).words;
  const stored = localStorage.getItem(key);
  s = stored ? restore(JSON.parse(stored)) : empty();
  issue();
  render();
  if ("serviceWorker" in navigator)
    navigator.serviceWorker
      .register("./sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        offline = true;
        if (tab === 3) render();
      })
      .catch(() => toast("离线缓存未完成，请联网刷新"));
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      dayCheck();
      sync();
    }
  });
  setInterval(() => {
    if (!document.hidden) dayCheck();
  }, 30000);
  sync();
}
init().catch(
  () =>
    (main.textContent =
      "未能打开词库或学习记录，请联网后刷新。请勿清除网站数据。"),
);
