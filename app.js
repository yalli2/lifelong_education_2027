/* 2027 평생학습 레이더 — 앱 로직 */
(function () {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem("ll27_" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("ll27_" + k, JSON.stringify(v)); } catch (e) {} }
  };
  const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); setTimeout(() => t.classList.remove("on"), 2200); };

  /* ---------- 날짜·상태 ---------- */
  const today = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const toD = s => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const diff = s => Math.round((toD(s) - today) / 86400000);
  const md = s => { if (!s) return ""; const d = toD(s); return `${d.getMonth() + 1}.${d.getDate()}`; };

  function status(p) {
    if (p.type === "상시") return { k: "always", label: "상시", cls: "b-always", big: "상시", small: "등록 가능" };
    if (p.start && diff(p.start) > 0 && (!p.end || diff(p.end) >= 0)) return { k: "wait", label: "접수 예정", cls: "b-wait", big: "D-" + diff(p.start), small: md(p.start) + " 시작" };
    if (!p.end) return { k: "check", label: "마감일 확인", cls: "b-check", big: "?", small: "공고 확인" };
    const d = diff(p.end);
    if (d < 0) return { k: "closed", label: "마감", cls: "b-closed", big: "마감", small: md(p.end) };
    if (d <= 7) return { k: "open", label: d === 0 ? "오늘 마감" : "마감 임박", cls: "b-soon", big: d === 0 ? "D-day" : "D-" + d, small: md(p.end) + " 마감" };
    return { k: "open", label: "접수중", cls: "b-open", big: "D-" + d, small: md(p.end) + " 마감" };
  }
  const allPosts = () => POSTINGS.concat(LS.get("custom", []));
  const naver = q => "https://search.naver.com/search.naver?query=" + encodeURIComponent(q);
  const naverNews = q => "https://search.naver.com/search.naver?where=news&sort=1&query=" + encodeURIComponent(q);
  const google = q => "https://www.google.com/search?q=" + encodeURIComponent(q + " site:go.kr");
  const stars = n => "★".repeat(n) + "☆".repeat(5 - n);

  /* ---------- 트래커 ---------- */
  const TRACK = ["", "관심", "서류 준비중", "제출 완료", "서류 합격", "최종 합격", "불합격·보류"];
  let tracker = LS.get("tracker", {}); // id -> {st, memo}
  const setTrack = (id, patch) => { tracker[id] = Object.assign({}, tracker[id], patch); LS.set("tracker", tracker); renderTracker(); renderKPI(); };

  /* ---------- 탭 ---------- */
  function go(p) {
    $$(".tab").forEach(t => t.classList.toggle("on", t.dataset.p === p));
    $$(".panel").forEach(s => s.classList.toggle("on", s.id === "p-" + p));
    if (location.hash !== "#" + p) history.replaceState(null, "", "#" + p);
    window.scrollTo({ top: p === "dash" ? 0 : $(".hero").offsetHeight - 10, behavior: "smooth" });
  }
  $$(".tab").forEach(t => t.onclick = () => go(t.dataset.p));

  /* ---------- KPI ---------- */
  function renderKPI() {
    const ps = allPosts().map(p => status(p).k);
    const cnt = k => ps.filter(x => x === k).length;
    const soon = allPosts().filter(p => p.end && diff(p.end) >= 0 && diff(p.end) <= 7).length;
    const applied = Object.values(tracker).filter(t => t.st && t.st !== "관심").length;
    const items = [
      [allPosts().length, "수집한 2027 공고", () => { go("posts"); }],
      [cnt("open"), "지금 접수중", () => { $("#f-status").value = "open"; renderPosts(); go("posts"); }],
      [soon, "7일 내 마감", () => { $("#f-status").value = "open"; renderPosts(); go("posts"); }],
      [EXPECTED.length, "곧 나올 공고", () => { go("posts"); setTimeout(() => $("#elist").scrollIntoView({ behavior: "smooth" }), 300); }],
      [applied, "내 지원 진행", () => go("tracker")]
    ];
    $("#kpis").innerHTML = items.map((x, i) => `<div class="kpi" data-i="${i}"><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");
    $$(".kpi").forEach(el => el.onclick = items[el.dataset.i][2]);
  }

  /* ---------- 공고 카드 ---------- */
  function postCard(p) {
    const s = status(p), tr = tracker[p.id] || {};
    const email = /이메일/.test(p.method || "");
    const docs = (p.docs || []).map(d => `<span class="chip">${esc(d)}</span>`).join("");
    return `<article class="card post ${s.k === "closed" ? "closed" : ""}" id="post-${esc(p.id)}">
      <div class="dday"><b>${s.big}</b><span>${s.small}</span></div>
      <div>
        <div class="head"><span class="badge ${s.cls}">${s.label}</span><span class="badge b-type">${esc(p.type)}</span><span class="badge">${esc(p.sido)} ${esc(p.city)}</span><span class="stars" title="다인에듀 적합도">${stars(p.fit || 3)}</span>${p.custom ? '<span class="badge b-always">직접 추가</span>' : ""}</div>
        <h4>${esc(p.org)} · ${esc(p.title)}</h4>
        <dl class="meta">
          <dt>모집</dt><dd>${esc(p.count)}</dd>
          <dt>분야</dt><dd>${esc(p.fields)}</dd>
          <dt>접수</dt><dd>${p.start ? esc(p.start) : ""}${p.start || p.end ? " ~ " : ""}${p.end ? esc(p.end) : (p.type === "상시" ? "상시" : "")}</dd>
          <dt>방법</dt><dd>${esc(p.method)}</dd>
          ${p.result ? `<dt>발표</dt><dd>${esc(p.result)}</dd>` : ""}
          ${p.period ? `<dt>활동 기간</dt><dd>${esc(p.period)}</dd>` : ""}
          ${p.tel ? `<dt>문의</dt><dd>${esc(p.tel)}</dd>` : ""}
        </dl>
        ${p.tip ? `<div class="tip">💡 ${esc(p.tip)}</div>` : ""}
        ${docs ? `<div class="note">제출 서류</div><div class="docs-chips">${docs}</div>` : ""}
        <div class="actions">
          ${p.official ? `<a class="btn sm pri" href="${esc(p.official)}" target="_blank" rel="noopener">📎 원 공고·첨부서식</a>` : ""}
          ${p.source && p.source !== p.official ? `<a class="btn sm" href="${esc(p.source)}" target="_blank" rel="noopener">📰 ${esc(p.sourceName || "출처")}</a>` : ""}
          <a class="btn sm" href="${naver(p.q || p.org + " " + p.title)}" target="_blank" rel="noopener">🔎 공식 공고 찾기</a>
          <button class="btn sm ghost" data-doc="${esc(p.id)}">📝 서류 작성</button>
          ${email ? `<a class="btn sm ghost" href="mailto:?subject=${encodeURIComponent(`[강사 지원] ${p.org} 2027 강사 지원 - ${DEFAULT_PROFILE.name}`)}&body=${encodeURIComponent(`안녕하십니까.\n${p.title}에 지원하는 ${DEFAULT_PROFILE.orgName} 대표 ${DEFAULT_PROFILE.name}입니다.\n지원서류를 첨부하여 제출합니다.\n\n감사합니다.\n${DEFAULT_PROFILE.name} 드림\n${DEFAULT_PROFILE.orgTel} / ${DEFAULT_PROFILE.orgEmail}`)}">✉️ 제출 메일 쓰기</a>` : ""}
          ${p.custom ? `<button class="btn sm" data-del="${esc(p.id)}">삭제</button>` : ""}
          <span class="track">상태 <select data-track="${esc(p.id)}">${TRACK.map(t => `<option ${tr.st === t ? "selected" : ""} value="${t}">${t || "—"}</option>`).join("")}</select></span>
        </div>
      </div>
    </article>`;
  }

  function bindPostActions(root) {
    root.querySelectorAll("[data-track]").forEach(el => el.onchange = () => { setTrack(el.dataset.track, { st: el.value }); toast("지원 현황에 반영했습니다"); });
    root.querySelectorAll("[data-doc]").forEach(el => el.onclick = () => { docState.post = el.dataset.doc; $("#d-post").value = el.dataset.doc; renderDoc(); go("docs"); });
    root.querySelectorAll("[data-del]").forEach(el => el.onclick = () => {
      if (!confirm("이 공고를 삭제할까요?")) return;
      LS.set("custom", LS.get("custom", []).filter(x => x.id !== el.dataset.del)); renderAll();
    });
  }

  function renderPosts() {
    const q = $("#f-q").value.trim().toLowerCase(), sido = $("#f-sido").value, type = $("#f-type").value, st = $("#f-status").value, sort = $("#f-sort").value;
    let list = allPosts().filter(p => {
      const hay = [p.sido, p.city, p.org, p.title, p.fields, p.type, p.method, p.tip].join(" ").toLowerCase();
      return (!q || q.split(/\s+/).every(w => hay.includes(w))) && (!sido || p.sido === sido) && (!type || p.type === type) && (!st || status(p).k === st);
    });
    const rank = { open: 0, wait: 1, check: 2, always: 3, closed: 4 };
    list.sort((a, b) => {
      if (sort === "fit") return (b.fit || 0) - (a.fit || 0) || rank[status(a).k] - rank[status(b).k];
      const ra = rank[status(a).k], rb = rank[status(b).k];
      if (ra !== rb) return ra - rb;
      if (ra === 4) return (b.end || "").localeCompare(a.end || "");
      return (a.end || "9").localeCompare(b.end || "9");
    });
    $("#plist").innerHTML = list.length ? list.map(postCard).join("") : `<div class="card empty">조건에 맞는 공고가 없습니다.</div>`;
    bindPostActions($("#plist"));
  }

  function renderExpected() {
    $("#elist").innerHTML = EXPECTED.map(e => `<div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      <span class="badge b-wait">${esc(e.when)}</span>
      <div style="flex:1;min-width:240px"><b>${esc(e.org)}</b> · ${esc(e.title)} <span class="badge">${esc(e.sido)} ${esc(e.city)}</span><div class="note">근거: ${esc(e.basis)}</div></div>
      <a class="btn sm" href="${naverNews(e.q)}" target="_blank" rel="noopener">🔎 최신 공고 확인</a></div>`).join("");
    $("#dash-expected").innerHTML = EXPECTED.slice(0, 6).map(e => `<div class="tl-item"><span class="badge b-wait">${esc(e.when)}</span><div style="flex:1">${esc(e.org)}<div class="note">${esc(e.title)}</div></div><a class="btn sm" href="${naverNews(e.q)}" target="_blank" rel="noopener">확인</a></div>`).join("");
  }

  function renderDash() {
    const open = allPosts().filter(p => ["open", "wait", "check", "always"].includes(status(p).k))
      .sort((a, b) => (b.fit || 0) - (a.fit || 0));
    $("#dash-open").innerHTML = open.length ? open.map(p => { const s = status(p); return `<div class="tl-item"><span class="badge ${s.cls}">${s.big}</span><div style="flex:1"><b>${esc(p.org)}</b><div class="note">${esc(p.title)} · ${stars(p.fit || 3)}</div></div><button class="btn sm" data-jump="${esc(p.id)}">보기</button></div>`; }).join("") : `<p class="note">현재 접수 가능한 공고가 없습니다.</p>`;
    $$("#dash-open [data-jump]").forEach(b => b.onclick = () => { $("#f-status").value = ""; $("#f-q").value = ""; renderPosts(); go("posts"); setTimeout(() => { const el = document.getElementById("post-" + b.dataset.jump); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 350); });
    $("#portals").innerHTML = PORTALS.map(p => `<a class="card" style="text-decoration:none;color:inherit;padding:12px" href="${p.url}" target="_blank" rel="noopener"><b style="color:var(--p700)">${esc(p.name)} ↗</b><div class="note">${esc(p.desc)}</div></a>`).join("");
  }

  /* ---------- 전국 시군구 ---------- */
  let rgSido = "경기", rgKw = "2027 평생학습 강사 모집";
  let checked = LS.get("checked", {});
  const totalSgg = Object.values(REGIONS).reduce((a, r) => a + r.list.length, 0);
  function renderRegions() {
    const hasPost = new Set(allPosts().map(p => p.sido + "|" + p.city));
    $("#sido-bar").innerHTML = Object.keys(REGIONS).map(s => {
      const n = REGIONS[s].list.length, c = REGIONS[s].list.filter(x => checked[s + "|" + x]).length;
      return `<button class="${s === rgSido ? "on" : ""}" data-s="${s}">${s} <small>${c}/${n}</small></button>`;
    }).join("");
    $$("#sido-bar button").forEach(b => b.onclick = () => { rgSido = b.dataset.s; renderRegions(); });
    const R = REGIONS[rgSido];
    const sidoFull = { 서울: "서울", 부산: "부산", 대구: "대구", 인천: "인천", 광주: "광주", 대전: "대전", 울산: "울산", 세종: "", 경기: "", 강원: "", 충북: "", 충남: "", 전북: "", 전남: "", 경북: "", 경남: "", 제주: "제주" }[rgSido];
    const head = `<div class="rcard has" style="grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="flex:1">${rgSido} 광역 — 시도 평생교육진흥원·여성회관·시민대학</b>
      <div class="lnks"><a href="${naverNews(rgSido + " 평생교육진흥원 " + rgKw)}" target="_blank" rel="noopener">뉴스</a><a href="${naver(rgSido + " 여성회관 2027 강사 모집")}" target="_blank" rel="noopener">여성회관</a><a href="${naver(rgSido + " 시민대학 2027 강사 모집")}" target="_blank" rel="noopener">시민대학</a></div></div>`;
    $("#rgrid").innerHTML = head + R.list.map(c => {
      const key = rgSido + "|" + c, name = (sidoFull ? sidoFull + " " : "") + c;
      const q = `${name} ${rgKw}`;
      const posted = hasPost.has(key) || (c.endsWith("시") && hasPost.has(rgSido + "|" + c));
      return `<div class="rcard ${posted ? "has" : ""} ${checked[key] ? "done" : ""}">
        <div class="nm">${esc(c)} ${posted ? '<span class="badge b-always">공고 있음</span>' : ""}</div>
        <div class="lnks">
          <a href="${naverNews(q)}" target="_blank" rel="noopener">최신 뉴스</a>
          <a href="${naver(q)}" target="_blank" rel="noopener">통합검색</a>
          <a href="${google(name + " 평생학습 강사 모집 2027")}" target="_blank" rel="noopener">공고(go.kr)</a>
        </div>
        <label><input type="checkbox" data-ck="${esc(key)}" ${checked[key] ? "checked" : ""}> 확인 완료</label>
      </div>`;
    }).join("");
    $$("#rgrid [data-ck]").forEach(cb => cb.onchange = () => { if (cb.checked) checked[cb.dataset.ck] = 1; else delete checked[cb.dataset.ck]; LS.set("checked", checked); renderRegions(); });
    const done = Object.keys(checked).length;
    $("#rg-prog").style.width = (done / totalSgg * 100).toFixed(1) + "%";
    $("#rg-prog-t").textContent = `${done} / ${totalSgg}곳 확인`;
  }
  $$("#rg-kw button").forEach(b => b.onclick = () => { $$("#rg-kw button").forEach(x => x.classList.remove("on")); b.classList.add("on"); rgKw = b.dataset.k; renderRegions(); });

  /* ---------- 서류 작성 ---------- */
  const PROFILE_FIELDS = [
    ["name", "성명"], ["birth", "생년월일"], ["phone", "휴대전화"], ["email", "이메일"], ["address", "주소"],
    ["education", "학력 (한 줄에 하나)", 1], ["certificates", "자격증 (한 줄에 하나)", 1],
    ["careerLecture", "강의 경력 (기간 | 기관 | 내용)", 1], ["careerAbroad", "해외 경력 (기간 | 국가 | 내용)", 1], ["awards", "수상 (한 줄에 하나)", 1],
    ["orgName", "기관명"], ["orgShort", "기관 약칭"], ["orgRep", "대표자"], ["orgTel", "기관 전화"], ["orgEmail", "기관 이메일"], ["orgWeb", "홈페이지"], ["orgFound", "설립·인가"], ["orgBiz", "주요 사업", 1]
  ];
  const EDIT_LABELS = {
    intro: [["motive", "지원 동기"], ["expertise", "전문성과 경력"], ["method", "강의 철학·운영 방법"], ["manage", "수강생 관리·성과 계획"], ["vision", "포부"]],
    plan: [["method", "교육 방법"], ["evaluation", "평가 방법"], ["note", "비고"]],
    proposal: [["background", "제안 배경"], ["diff", "차별성"], ["kpi", "성과 지표"], ["rate", "강사료 (시간당, 원)", "num"]]
  };
  let profile = Object.assign({}, DEFAULT_PROFILE, LS.get("profile", {}));
  let edits = LS.get("edits", {}); // key: type|post|prog -> {field: value}
  const docState = { type: "apply", post: "", prog: "sp-basic", date: new Date().toISOString().slice(0, 10) };

  function ctx() {
    const post = allPosts().find(p => p.id === docState.post) || null;
    const prog = PROGRAMS.find(p => p.id === docState.prog) || null;
    const c = { P: profile, post, prog, date: docState.date };
    const key = docState.type + "|" + docState.post + "|" + docState.prog;
    c.E = Object.assign({}, DocBuilder.defaultEdits(docState.type, c), edits[key] || {});
    c.key = key;
    return c;
  }

  function renderDocSide() {
    $("#doclist").innerHTML = DocBuilder.DOC_TYPES.map(d => `<button class="${d.id === docState.type ? "on" : ""}" data-t="${d.id}">${d.name}</button>`).join("");
    $$("#doclist button").forEach(b => b.onclick = () => { docState.type = b.dataset.t; renderDocSide(); renderDoc(); });
    const sel = $("#d-post"), cur = docState.post;
    sel.innerHTML = `<option value="">(공고 선택 안 함)</option>` + allPosts().map(p => `<option value="${esc(p.id)}">[${status(p).label}] ${esc(p.org)} – ${esc(p.title)}</option>`).join("");
    sel.value = cur;
    $("#d-prog").innerHTML = PROGRAMS.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
    $("#d-prog").value = docState.prog;
    $("#d-date").value = docState.date;
  }

  function renderEditFields() {
    const c = ctx(), L = EDIT_LABELS[docState.type];
    $("#edit-box").style.display = L ? "" : "none";
    if (!L) return;
    $("#edit-fields").innerHTML = L.map(([k, label, kind]) => `<label class="f">${label}</label>` +
      (kind === "num" ? `<input type="number" data-e="${k}" value="${esc(c.E[k])}">` : `<textarea data-e="${k}" rows="4">${esc(c.E[k])}</textarea>`)).join("");
    $$("#edit-fields [data-e]").forEach(el => el.oninput = () => {
      const c2 = ctx(); edits[c2.key] = Object.assign({}, edits[c2.key], { [el.dataset.e]: el.value }); LS.set("edits", edits); renderPaper();
    });
  }

  function renderProfileFields() {
    $("#profile-fields").innerHTML = PROFILE_FIELDS.map(([k, label, ta]) => `<label class="f">${label}</label>` +
      (ta ? `<textarea data-pf="${k}" rows="${k.startsWith("career") ? 6 : 3}">${esc(profile[k])}</textarea>` : `<input type="text" data-pf="${k}" value="${esc(profile[k])}">`)).join("");
    $$("#profile-fields [data-pf]").forEach(el => el.oninput = () => { profile[el.dataset.pf] = el.value; LS.set("profile", profile); renderPaper(); });
  }

  function renderPaper() {
    const B = DocBuilder.build(docState.type, ctx());
    $("#paper").innerHTML = DocBuilder.toHTML(B);
    const post = allPosts().find(p => p.id === docState.post);
    const o = $("#btn-origin");
    if (post && (post.official || post.source)) { o.href = post.official || post.source; o.style.display = ""; } else o.style.display = "none";
  }
  function renderDoc() { renderDocSide(); renderEditFields(); renderPaper(); }

  $("#d-post").onchange = e => { docState.post = e.target.value; renderEditFields(); renderPaper(); };
  $("#d-prog").onchange = e => { docState.prog = e.target.value; renderEditFields(); renderPaper(); };
  $("#d-date").onchange = e => { docState.date = e.target.value; renderPaper(); };
  $("#btn-reset-edit").onclick = () => { delete edits[ctx().key]; LS.set("edits", edits); renderEditFields(); renderPaper(); toast("기본 문구로 되돌렸습니다"); };
  $("#btn-reset-profile").onclick = () => { if (!confirm("입력한 정보를 지우고 기본값으로 되돌릴까요?")) return; profile = Object.assign({}, DEFAULT_PROFILE); LS.set("profile", profile); renderProfileFields(); renderPaper(); };

  const fileName = (type) => {
    const d = DocBuilder.DOC_TYPES.find(x => x.id === type).name.replace(/[()·\/]/g, "");
    const post = allPosts().find(p => p.id === docState.post);
    return `${post ? post.org.replace(/[\\/:*?"<>|()\s]/g, "") + "_" : ""}${d}_${profile.name}.docx`;
  };
  function saveBlob(blob, name) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  async function downloadType(type) {
    const prev = docState.type; docState.type = type;
    const B = DocBuilder.build(type, ctx()); docState.type = prev;
    const name = fileName(type);
    if (window.docx) {
      const blob = await docx.Packer.toBlob(DocBuilder.toDocx(B, docx));
      saveBlob(blob, name);
    } else { // 오프라인 대비: Word가 여는 HTML 문서
      const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>body{font-family:'맑은 고딕'}table{border-collapse:collapse;width:100%}td,th{border:1px solid #777;padding:5px}th{background:#eeeaf6}.d-title{text-align:center;font-size:20pt;font-weight:bold}.d-sub{text-align:center}.d-h{font-weight:bold;background:#f1edf9;margin-top:14pt}.d-sign{text-align:right}.d-center{text-align:center}</style></head><body>${DocBuilder.toHTML(B)}</body></html>`;
      saveBlob(new Blob(["﻿" + html], { type: "application/msword" }), name.replace(".docx", ".doc"));
    }
  }
  $("#btn-docx").onclick = () => downloadType(docState.type).then(() => toast("Word 파일을 내려받았습니다"));
  $("#btn-set").onclick = async () => {
    const post = allPosts().find(p => p.id === docState.post);
    const set = ["apply", "plan", "intro", "privacy"].concat(post && post.type === "프로그램제안" ? ["proposal"] : []).concat(post && /제안|공모/.test(post.title) && !(post.type === "프로그램제안") ? ["proposal"] : []);
    for (const t of set) { await downloadType(t); await new Promise(r => setTimeout(r, 500)); }
    toast(`${set.length}개 서류를 내려받았습니다`);
  };
  $("#btn-print").onclick = () => { const w = window.open("", "_blank"); w.document.write(`<html><head><meta charset="utf-8"><title>${fileName(docState.type).replace(".docx", "")}</title><link rel="stylesheet" href="styles.css"><style>body{background:#fff}.paper{box-shadow:none;border:0;max-width:none;padding:0}@page{size:A4;margin:18mm}</style></head><body><div class="paper">${$("#paper").innerHTML}</div><script>setTimeout(()=>print(),400)<\/script></body></html>`); w.document.close(); };
  $("#btn-copy").onclick = () => { navigator.clipboard.writeText(DocBuilder.toText(DocBuilder.build(docState.type, ctx()))).then(() => toast("본문을 복사했습니다 — 기관 서식(hwp)에 붙여넣으세요")); };

  /* ---------- 프로그램 ---------- */
  function renderPrograms() {
    $("#prog-list").innerHTML = PROGRAMS.map(p => `<div class="card prog">
      <h4>${esc(p.name)}</h4>
      <div class="row"><span class="badge b-type">${esc(p.cat)}</span><span class="badge">${esc(p.mode)}</span><span class="badge">${p.sessions}차시 × ${p.hours}h</span><span class="badge">정원 ${esc(p.cap)}</span></div>
      <div class="note">대상: ${esc(p.target)}</div>
      <p style="margin:8px 0">${esc(p.goal)}</p>
      <details><summary>차시별 계획 보기</summary><ol>${p.plan.map(x => `<li>${esc(x)}</li>`).join("")}</ol></details>
      <div class="actions">
        <button class="btn sm pri" data-pp="${p.id}" data-pt="plan">강의계획서 만들기</button>
        <button class="btn sm" data-pp="${p.id}" data-pt="proposal">제안서 만들기</button>
        ${p.link ? `<a class="btn sm ghost" href="${p.link}" target="_blank" rel="noopener">학습 사이트 ↗</a>` : ""}
      </div></div>`).join("");
    $$("#prog-list [data-pp]").forEach(b => b.onclick = () => { docState.prog = b.dataset.pp; docState.type = b.dataset.pt; renderDoc(); go("docs"); });
  }

  /* ---------- 지원 현황 ---------- */
  function renderTracker() {
    const rows = allPosts().filter(p => tracker[p.id] && tracker[p.id].st);
    $("#tracker-table").innerHTML = rows.length ? `<table class="tt"><tr><th>기관 · 공고</th><th>마감</th><th>상태</th><th>메모</th></tr>${rows.map(p => {
      const s = status(p), t = tracker[p.id];
      return `<tr><td><b>${esc(p.org)}</b><div class="note">${esc(p.title)}</div></td><td><span class="badge ${s.cls}">${s.big}</span><div class="note">${esc(p.end || "")}</div></td>
      <td><select data-track2="${esc(p.id)}">${TRACK.map(x => `<option ${t.st === x ? "selected" : ""} value="${x}">${x || "—"}</option>`).join("")}</select></td>
      <td><input type="text" data-memo="${esc(p.id)}" value="${esc(t.memo || "")}" placeholder="예: 12/3 이메일 제출, 면접 12/15" style="width:100%"></td></tr>`;
    }).join("")}</table>` : `<div class="card empty">아직 표시한 공고가 없습니다. ‘모집공고’ 탭의 카드에서 상태를 골라 보세요.</div>`;
    $$("[data-track2]").forEach(el => el.onchange = () => setTrack(el.dataset.track2, { st: el.value }));
    $$("[data-memo]").forEach(el => el.onchange = () => setTrack(el.dataset.memo, { memo: el.value }));

    const withEnd = allPosts().filter(p => p.end).sort((a, b) => a.end.localeCompare(b.end));
    const groups = {};
    withEnd.forEach(p => { const k = p.end.slice(0, 7); (groups[k] = groups[k] || []).push(p); });
    $("#timeline").innerHTML = Object.keys(groups).sort().reverse().map(k => `<div class="month"><h4>${k.replace("-", "년 ")}월</h4>${groups[k].map(p => {
      const s = status(p); return `<div class="tl-item"><span class="d">${md(p.end)}</span><span class="badge ${s.cls}">${s.label}</span><div style="flex:1">${esc(p.org)} · ${esc(p.title)}</div>${tracker[p.id] && tracker[p.id].st ? `<span class="badge b-always">${esc(tracker[p.id].st)}</span>` : ""}</div>`;
    }).join("")}</div>`).join("");
  }
  $("#btn-export").onclick = () => saveBlob(new Blob([JSON.stringify({ tracker, custom: LS.get("custom", []), checked, profile, edits }, null, 2)], { type: "application/json" }), "lifelong2027_지원현황.json");
  $("#imp").onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const o = JSON.parse(t); if (o.tracker) { tracker = o.tracker; LS.set("tracker", tracker); } if (o.custom) LS.set("custom", o.custom); if (o.checked) { checked = o.checked; LS.set("checked", checked); } if (o.profile) { profile = o.profile; LS.set("profile", profile); } if (o.edits) { edits = o.edits; LS.set("edits", edits); } renderAll(); toast("가져왔습니다"); }).catch(() => toast("파일을 읽지 못했습니다"));
  };

  /* ---------- 공고 추가 ---------- */
  $("#m-sido").innerHTML = Object.keys(REGIONS).map(s => `<option>${s}</option>`).join("");
  $("#btn-add").onclick = () => $("#modal").classList.add("on");
  $("#m-cancel").onclick = () => $("#modal").classList.remove("on");
  $("#m-save").onclick = () => {
    const v = id => $("#m-" + id).value.trim();
    if (!v("org") || !v("title")) { toast("기관명과 공고 제목을 입력하세요"); return; }
    const p = { id: "c" + Date.now(), custom: true, sido: v("sido"), city: v("city"), org: v("org"), title: v("title"), type: v("type"), count: v("count"), fields: v("fields"), start: v("start"), end: v("end"), method: v("method"), official: v("url"), source: "", tip: v("tip"), fit: 4, docs: ["강사 지원서", "강의계획서", "자기소개서", "개인정보 동의서"], q: v("org") + " " + v("title") };
    const c = LS.get("custom", []); c.push(p); LS.set("custom", c);
    $("#modal").classList.remove("on"); $$("#modal input,#modal textarea").forEach(i => i.value = ""); renderAll(); toast("공고를 추가했습니다");
  };

  /* ---------- 필터 ---------- */
  $("#f-sido").innerHTML += Object.keys(REGIONS).map(s => `<option>${s}</option>`).join("");
  ["#f-q", "#f-sido", "#f-type", "#f-status", "#f-sort"].forEach(s => $(s).addEventListener("input", renderPosts));
  $("#upd").textContent = DATA_UPDATED;

  function renderAll() { renderKPI(); renderDash(); renderPosts(); renderExpected(); renderRegions(); renderDoc(); renderProfileFields(); renderPrograms(); renderTracker(); }
  renderAll();
  const h = location.hash.slice(1);
  if (h && document.getElementById("p-" + h)) go(h);
})();
