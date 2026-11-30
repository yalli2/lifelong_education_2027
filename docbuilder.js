/* =========================================================
   서류 빌더: 블록 → HTML 미리보기 / Word(.docx)
   블록 형식
     {t:'title',text} {t:'sub',text} {t:'h',text} {t:'p',text}
     {t:'table',widths:[..%],rows:[[cell..]]}  cell = "문자" | {text,head,span,center}
     {t:'sign',lines:[..]}  {t:'center',text}
   ========================================================= */
(function (root) {
  const DOC_TYPES = [
    { id: "apply", name: "강사 지원서(이력서)" },
    { id: "plan", name: "강의계획서" },
    { id: "intro", name: "자기소개서" },
    { id: "proposal", name: "프로그램 제안서(기관)" },
    { id: "privacy", name: "개인정보 수집·이용 동의서" },
    { id: "crime", name: "성범죄 경력조회 동의서" },
    { id: "return", name: "채용서류 반환청구서" }
  ];

  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
  const fmtDate = d => { if (!d) return ""; const [y, m, dd] = d.split("-"); return `${y}년 ${Number(m)}월 ${Number(dd)}일`; };
  const won = n => Number(n || 0).toLocaleString("ko-KR") + "원";
  const H = (text) => ({ text, head: true });

  /* ---------- 기본 문구 ---------- */
  function defaultEdits(type, ctx) {
    const { P, post, prog } = ctx;
    const org = post ? post.org : "귀 기관";
    const pn = prog ? prog.name : "외국어 강좌";
    if (type === "intro") return {
      motive: `${org}의 2027년 평생학습 프로그램에 「${pn}」 강좌로 지원합니다. 저는 스페인어권에서 약 10년간 일하며 언어가 사람과 기회를 잇는 힘을 직접 경험했습니다. 귀 기관 시민들이 외국어를 ‘시험 과목’이 아니라 ‘삶을 넓히는 도구’로 만나도록 돕고 싶어 지원하게 되었습니다.`,
      expertise: `도미니카공화국(INAPA·UNDP 재난예방 프로젝트), 적도기니(오얄라 신도시 감리), 칠레(차카오 교량 건설현장)에서 현지어로 업무를 수행했습니다. 귀국 후에는 기업(MDHTech, 2019~), 청소년수련관, 노인복지관, 자원봉사센터, 백화점 문화센터, 국제학교 등에서 성인·시니어·청소년을 가르쳐 왔으며, 2024년 2월 교육부 인가를 받은 원격평생교육시설 ‘${P.orgName}’를 운영하고 있습니다.`,
      method: `수업은 ‘듣고 따라 말하기 → 상황 롤플레이 → 생활 속 적용’ 순서로 진행합니다. 매 차시 인터랙티브 학습 사이트와 원어민 음성 자료를 제공해 수업 밖에서도 복습할 수 있게 하고, 대면·실시간 화상 어느 방식이든 같은 품질로 운영합니다.`,
      manage: `첫 시간 진단과 중간 점검으로 수준을 맞추고, 결석자에게는 온라인 복습 자료를 보냅니다. 수료 시 짧은 발표회를 열어 성취감을 높이고, 원하는 수강생은 학습 동아리로 이어지도록 돕겠습니다. 만족도 조사 결과는 다음 기수 계획에 반영합니다.`,
      vision: `${org}에서 시작한 배움이 지역의 외국어 학습 동아리와 다문화 교류로 이어지도록, 성실하고 책임감 있는 강사가 되겠습니다.`
    };
    if (type === "plan") return {
      method: `강의식 20% + 말하기·롤플레이 60% + 정리·피드백 20%\n매 차시 복습용 온라인 자료 제공 (${P.orgWeb})`,
      evaluation: "출석률(80% 이상 수료), 차시별 말하기 활동 참여, 최종 발표, 수강생 만족도 설문",
      note: "운영 방식(대면·실시간 화상)과 시간대는 기관 일정에 맞춰 조정 가능합니다."
    };
    if (type === "proposal") return {
      background: `디지털 전환과 해외여행·이주 증가로 외국어와 다문화 이해 수요가 커지고 있으나, 시민이 가까이에서 꾸준히 배울 수 있는 실용 외국어 과정은 부족합니다. 특히 이동이 어려운 시니어·직장인을 위한 비대면 과정이 필요합니다.`,
      diff: `① 해외 현장 10년 경력 강사의 실전형 수업\n② 교육부 인가 원격평생교육시설의 온라인 학습방·인터랙티브 사이트 무상 제공\n③ 대면·실시간 화상·블렌디드 중 기관 여건에 맞춘 운영\n④ 수료 후 학습 동아리·재능나눔으로 연계`,
      kpi: "수료율 80% 이상, 만족도 4.5/5 이상, 학습 동아리 1개 이상 결성, 차기 기수 재수강률 30% 이상",
      rate: "50000"
    };
    return {};
  }

  /* ---------- 서류별 블록 ---------- */
  function build(type, ctx) {
    const { P, post, prog, date, E } = ctx;
    const year = "2027";
    const org = post ? post.org : "";
    const pn = prog ? prog.name : "";
    const today = fmtDate(date);
    const B = [];

    if (type === "apply") {
      B.push({ t: "title", text: `${year}년 평생학습 프로그램 강사 지원서` });
      B.push({ t: "sub", text: org ? `[지원기관] ${org} — ${post.title}` : "" });
      B.push({ t: "table", widths: [18, 32, 18, 32], rows: [
        [H("지원 강좌"), { text: pn, span: 3 }],
        [H("분야"), prog ? prog.cat : "", H("운영 방식"), prog ? prog.mode : ""],
        [H("성 명"), P.name, H("생년월일"), P.birth],
        [H("휴대전화"), P.phone, H("이메일"), P.email],
        [H("주 소"), { text: P.address, span: 3 }],
        [H("소 속"), { text: `${P.orgName} 대표`, span: 3 }]
      ]});
      B.push({ t: "h", text: "1. 학력" });
      B.push({ t: "table", widths: [100], rows: (lines(P.education).length ? lines(P.education) : ["(학력을 입력하세요)"]).map(x => [x]) });
      B.push({ t: "h", text: "2. 자격증" });
      B.push({ t: "table", widths: [100], rows: (lines(P.certificates).length ? lines(P.certificates) : ["(자격증을 입력하세요)"]).map(x => [x]) });
      B.push({ t: "h", text: "3. 강의 경력" });
      B.push({ t: "table", widths: [24, 36, 40], rows: [[H("기간"), H("기관"), H("강의 내용")]].concat(lines(P.careerLecture).map(l => { const a = l.split("|").map(s => s.trim()); return a.length >= 3 ? [a[0], a[1], a.slice(2).join(" ")] : ["", a[0], a[1] || ""]; })) });
      B.push({ t: "h", text: "4. 해외 근무 경력" });
      B.push({ t: "table", widths: [24, 18, 58], rows: [[H("기간"), H("국가"), H("내용")]].concat(lines(P.careerAbroad).map(l => { const a = l.split("|").map(s => s.trim()); return [a[0] || "", a[1] || "", a.slice(2).join(" ")]; })) });
      B.push({ t: "h", text: "5. 수상 및 기타" });
      B.push({ t: "table", widths: [100], rows: lines(P.awards).map(x => [x]) });
      B.push({ t: "sign", lines: ["위 기재 사항은 사실과 다름없음을 확인합니다.", today, `지원자 : ${P.name}  (서명 또는 인)`] });
      if (org) B.push({ t: "center", text: `${org}장 귀하` });
    }

    if (type === "plan") {
      const s = prog || { name: "", cat: "", target: "", cap: "", mode: "", sessions: 12, hours: 2, goal: "", plan: [], material: "", effect: "" };
      B.push({ t: "title", text: "강 의 계 획 서" });
      B.push({ t: "sub", text: org ? `${org} · ${year}년` : `${year}년` });
      B.push({ t: "table", widths: [18, 32, 18, 32], rows: [
        [H("강좌명"), { text: s.name, span: 3 }],
        [H("강사명"), `${P.name} (${P.orgShort})`, H("분야(6진)"), s.cat],
        [H("교육 대상"), s.target, H("정 원"), s.cap],
        [H("운영 방식"), s.mode, H("차시·시간"), `총 ${s.sessions}차시 (차시당 ${s.hours}시간)`]
      ]});
      B.push({ t: "h", text: "1. 교육 목표" });
      B.push({ t: "p", text: s.goal });
      B.push({ t: "h", text: "2. 교육 방법" });
      B.push({ t: "p", text: E.method });
      B.push({ t: "h", text: "3. 차시별 운영 계획" });
      B.push({ t: "table", widths: [10, 90], rows: [[H("차시"), H("주제 및 활동")]].concat(s.plan.map((x, i) => [{ text: String(i + 1), center: true }, x])) });
      B.push({ t: "h", text: "4. 교재 및 준비물" });
      B.push({ t: "p", text: s.material + (s.link ? `\n온라인 학습 자료: ${s.link}` : "") });
      B.push({ t: "h", text: "5. 평가 방법" });
      B.push({ t: "p", text: E.evaluation });
      B.push({ t: "h", text: "6. 기대 효과" });
      B.push({ t: "p", text: s.effect });
      if (E.note) { B.push({ t: "h", text: "7. 비고" }); B.push({ t: "p", text: E.note }); }
      B.push({ t: "sign", lines: [today, `작성자 : ${P.name}  (서명)`] });
    }

    if (type === "intro") {
      B.push({ t: "title", text: "자 기 소 개 서" });
      B.push({ t: "sub", text: `${org ? org + " · " : ""}지원 강좌: ${pn}` });
      [["1. 지원 동기", E.motive], ["2. 전문성과 강의 경력", E.expertise], ["3. 강의 철학과 운영 방법", E.method], ["4. 수강생 관리 및 성과 계획", E.manage], ["5. 포부", E.vision]]
        .forEach(([h, p]) => { B.push({ t: "h", text: h }); B.push({ t: "p", text: p }); });
      B.push({ t: "sign", lines: [today, `작성자 : ${P.name}  (서명)`] });
    }

    if (type === "proposal") {
      const s = prog || { name: "", cat: "", target: "", cap: "", mode: "", sessions: 0, hours: 0, goal: "", plan: [], effect: "" };
      const rate = Number(E.rate || 0), hrs = s.sessions * s.hours;
      B.push({ t: "title", text: `${year}년 평생학습 프로그램 제안서` });
      B.push({ t: "sub", text: org ? `${org} — ${post.title}` : "" });
      B.push({ t: "h", text: "1. 제안 기관 현황" });
      B.push({ t: "table", widths: [20, 30, 20, 30], rows: [
        [H("기관명"), { text: P.orgName, span: 3 }],
        [H("대표자"), P.orgRep, H("연락처"), P.orgTel],
        [H("이메일"), P.orgEmail, H("홈페이지"), P.orgWeb],
        [H("설립·인가"), { text: P.orgFound, span: 3 }],
        [H("주요 사업"), { text: P.orgBiz, span: 3 }]
      ]});
      B.push({ t: "h", text: "2. 프로그램 개요" });
      B.push({ t: "table", widths: [20, 30, 20, 30], rows: [
        [H("프로그램명"), { text: s.name, span: 3 }],
        [H("분야(6진)"), s.cat, H("대상"), s.target],
        [H("정원"), s.cap, H("운영 방식"), s.mode],
        [H("운영 규모"), { text: `${s.sessions}차시 × ${s.hours}시간 = 총 ${hrs}시간`, span: 3 }]
      ]});
      B.push({ t: "h", text: "3. 제안 배경 및 필요성" });
      B.push({ t: "p", text: E.background });
      B.push({ t: "h", text: "4. 목표" });
      B.push({ t: "p", text: s.goal });
      B.push({ t: "h", text: "5. 세부 내용" });
      B.push({ t: "table", widths: [10, 90], rows: [[H("차시"), H("내용")]].concat(s.plan.map((x, i) => [{ text: String(i + 1), center: true }, x])) });
      B.push({ t: "h", text: "6. 차별성" });
      B.push({ t: "p", text: E.diff });
      B.push({ t: "h", text: "7. 소요 예산(안)" });
      B.push({ t: "table", widths: [30, 40, 30], rows: [
        [H("항목"), H("산출 근거"), H("금액")],
        ["강사료", `${won(rate)} × ${hrs}시간`, won(rate * hrs)],
        ["교재·학습자료", "온라인 학습방·인터랙티브 사이트 무상 제공", "0원"],
        [H("합계"), "", won(rate * hrs)]
      ]});
      B.push({ t: "p", text: "※ 강사료는 기관 강사수당 지급 기준에 따릅니다." });
      B.push({ t: "h", text: "8. 성과 지표 및 기대 효과" });
      B.push({ t: "p", text: E.kpi + "\n" + s.effect });
      B.push({ t: "sign", lines: [today, `제안 기관 : ${P.orgName}`, `대표 : ${P.orgRep}  (인)`] });
    }

    if (type === "privacy") {
      B.push({ t: "title", text: "개인정보 수집·이용 및 제공 동의서" });
      B.push({ t: "sub", text: org ? `${org} 강사 모집` : "" });
      B.push({ t: "p", text: `${org || "모집 기관"}은(는) 강사 선발 및 위촉 업무를 위해 아래와 같이 개인정보를 수집·이용하고자 합니다. 내용을 읽고 동의 여부를 표시해 주십시오.` });
      B.push({ t: "table", widths: [22, 78], rows: [
        [H("수집·이용 목적"), "강사 지원자 심사·선발, 위촉 및 강사료 지급, 강좌 운영 연락"],
        [H("수집 항목"), "성명, 생년월일, 주소, 연락처, 이메일, 학력, 경력, 자격 사항\n(위촉 시) 계좌정보, 주민등록번호(강사료 원천징수용)"],
        [H("보유·이용 기간"), "선발 종료 후 관계 법령에 따른 기간 (불합격 시 채용절차법에 따라 파기)"],
        [H("동의 거부 권리"), "동의를 거부할 수 있으나, 거부 시 지원 및 선발이 제한될 수 있습니다."]
      ]});
      B.push({ t: "p", text: "개인정보 수집·이용에 동의합니까?            □ 동의함     □ 동의하지 않음" });
      B.push({ t: "p", text: "고유식별정보(주민등록번호) 수집에 동의합니까?  □ 동의함     □ 동의하지 않음" });
      B.push({ t: "p", text: "개인정보 제3자 제공(강사료 지급 관련 기관)에 동의합니까?  □ 동의함     □ 동의하지 않음" });
      B.push({ t: "sign", lines: [today, `동의자 : ${P.name}  (서명)`] });
      if (org) B.push({ t: "center", text: `${org}장 귀하` });
    }

    if (type === "crime") {
      B.push({ t: "title", text: "성범죄 경력 및 아동학대 관련 범죄전력 조회 동의서" });
      B.push({ t: "table", widths: [20, 30, 20, 30], rows: [
        [H("성 명"), P.name, H("생년월일"), P.birth],
        [H("주 소"), { text: P.address, span: 3 }],
        [H("연락처"), P.phone, H("지원 기관"), org]
      ]});
      B.push({ t: "p", text: "본인은 「아동·청소년의 성보호에 관한 법률」 제56조 및 「아동복지법」 제29조의3 등에 따라 위 기관이 본인의 성범죄 경력 및 아동학대 관련 범죄전력을 조회하는 것에 동의합니다." });
      B.push({ t: "p", text: "※ 조회를 위해 필요한 개인정보(성명, 생년월일 등)를 경찰관서에 제공하는 것에 동의합니다." });
      B.push({ t: "sign", lines: [today, `동의자 : ${P.name}  (서명)`] });
      if (org) B.push({ t: "center", text: `${org}장 귀하` });
    }

    if (type === "return") {
      B.push({ t: "title", text: "채용서류 반환 청구서" });
      B.push({ t: "table", widths: [20, 30, 20, 30], rows: [
        [H("청구인 성명"), P.name, H("생년월일"), P.birth],
        [H("주 소"), { text: P.address, span: 3 }],
        [H("연락처"), P.phone, H("이메일"), P.email],
        [H("응시 분야"), { text: `${org} ${pn}`, span: 3 }],
        [H("반환 청구 서류"), { text: "□ 지원서  □ 자격증 사본  □ 경력증명서  □ 기타(          )", span: 3 }],
        [H("반환 방법"), { text: "□ 방문 수령   □ 우편 수령(비용 청구인 부담)", span: 3 }]
      ]});
      B.push({ t: "p", text: "「채용절차의 공정화에 관한 법률」 제11조에 따라 위와 같이 채용서류의 반환을 청구합니다." });
      B.push({ t: "sign", lines: [today, `청구인 : ${P.name}  (서명)`] });
      if (org) B.push({ t: "center", text: `${org}장 귀하` });
    }
    return B;
  }

  /* ---------- HTML 렌더 ---------- */
  function toHTML(B) {
    return B.map(b => {
      if (b.t === "title") return `<div class="d-title">${esc(b.text)}</div>`;
      if (b.t === "sub") return b.text ? `<div class="d-sub">${esc(b.text)}</div>` : "";
      if (b.t === "h") return `<div class="d-h">${esc(b.text)}</div>`;
      if (b.t === "p") return `<div class="d-p">${esc(b.text)}</div>`;
      if (b.t === "center") return `<div class="d-center" style="margin-top:10px;font-weight:700">${esc(b.text)}</div>`;
      if (b.t === "sign") return `<div class="d-sign">${b.lines.map(esc).join("<br>")}</div>`;
      if (b.t === "table") {
        const cols = b.widths.map(w => `<col style="width:${w}%">`).join("");
        const rows = b.rows.map(r => "<tr>" + r.map(c => {
          const o = typeof c === "object" && c ? c : { text: c };
          const tag = o.head ? "th" : "td";
          return `<${tag}${o.span ? ` colspan="${o.span}"` : ""}${o.center ? ' style="text-align:center"' : ""}>${esc(o.text)}</${tag}>`;
        }).join("") + "</tr>").join("");
        return `<table><colgroup>${cols}</colgroup>${rows}</table>`;
      }
      return "";
    }).join("\n");
  }

  function toText(B) {
    return B.map(b => {
      if (b.t === "table") return b.rows.map(r => r.map(c => (typeof c === "object" && c ? c.text : c) || "").join(" | ")).join("\n");
      if (b.t === "sign") return b.lines.join("\n");
      if (b.t === "h") return "\n■ " + b.text;
      return b.text || "";
    }).join("\n");
  }

  /* ---------- DOCX 렌더 (docx 라이브러리 주입) ---------- */
  function toDocx(B, D) {
    const FONT = "맑은 고딕";
    const run = (text, o = {}) => new D.TextRun({ text, font: FONT, size: o.size || 21, bold: !!o.bold, color: o.color });
    const para = (text, o = {}) => {
      const parts = String(text || "").split("\n");
      const children = [];
      parts.forEach((t, i) => { if (i) children.push(new D.TextRun({ break: 1 })); children.push(run(t, o)); });
      return new D.Paragraph({ children, alignment: o.align, spacing: { after: o.after == null ? 80 : o.after, line: 300 }, shading: o.shade ? { type: D.ShadingType.CLEAR, fill: o.shade, color: "auto" } : undefined, border: o.leftBar ? { left: { style: D.BorderStyle.SINGLE, size: 24, color: "5B2FA0", space: 6 } } : undefined });
    };
    const bd = { style: D.BorderStyle.SINGLE, size: 4, color: "777777" };
    const borders = { top: bd, bottom: bd, left: bd, right: bd, insideHorizontal: bd, insideVertical: bd };
    const children = [];
    B.forEach(b => {
      if (b.t === "title") children.push(para(b.text, { size: 34, bold: true, align: D.AlignmentType.CENTER, after: 120 }));
      else if (b.t === "sub") { if (b.text) children.push(para(b.text, { size: 19, color: "555555", align: D.AlignmentType.CENTER, after: 240 })); }
      else if (b.t === "h") children.push(new D.Paragraph({ children: [run(b.text, { bold: true, size: 23 })], spacing: { before: 280, after: 100 }, shading: { type: D.ShadingType.CLEAR, fill: "F1EDF9", color: "auto" }, border: { left: { style: D.BorderStyle.SINGLE, size: 24, color: "5B2FA0", space: 6 } } }));
      else if (b.t === "p") children.push(para(b.text));
      else if (b.t === "center") children.push(para(b.text, { bold: true, align: D.AlignmentType.CENTER, after: 0 }));
      else if (b.t === "sign") { children.push(para("", { after: 200 })); b.lines.forEach(l => children.push(para(l, { align: D.AlignmentType.RIGHT, after: 120 }))); }
      else if (b.t === "table") {
        const rows = b.rows.map(r => new D.TableRow({ children: r.map((c, ci) => {
          const o = typeof c === "object" && c ? c : { text: c };
          let w = b.widths[ci] || 10;
          if (o.span) { w = 0; for (let k = 0; k < o.span; k++) w += b.widths[ci + k] || 0; }
          return new D.TableCell({
            children: [para(o.text, { bold: o.head, align: (o.head || o.center) ? D.AlignmentType.CENTER : undefined, after: 0, size: 20 })],
            columnSpan: o.span || 1,
            width: { size: Math.round(9638 * w / 100), type: D.WidthType.DXA },
            shading: o.head ? { type: D.ShadingType.CLEAR, fill: "EEEAF6", color: "auto" } : undefined,
            margins: { top: 80, bottom: 80, left: 110, right: 110 },
            verticalAlign: D.VerticalAlign.CENTER
          });
        }) }));
        children.push(new D.Table({ rows, width: { size: 9638, type: D.WidthType.DXA }, columnWidths: b.widths.map(x => Math.round(9638 * x / 100)), layout: D.TableLayoutType.FIXED, borders }));
        children.push(para("", { after: 60 }));
      }
    });
    return new D.Document({
      creator: "다인에듀",
      styles: { default: { document: { run: { font: FONT, size: 21 } } } },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }]
    });
  }

  const api = { DOC_TYPES, defaultEdits, build, toHTML, toText, toDocx, fmtDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DocBuilder = api;
})(this);
