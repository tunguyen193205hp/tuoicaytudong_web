/* Bộ điều khiển 4 tab: Phân tích, Mô hình hệ thống, Quy trình, Mô phỏng */
(function () {
  const view = document.getElementById("view");
  const pop = document.getElementById("pop");
  const D = window.SITE_DATA;

  const PROTO_COLOR = {
    http: "#1d5fd1",
    mqtt: "#7a3bc8",
    uart: "#a84b08",
    gpio: "#b91c5c",
    ws: "#0f766e",
    mem: "#475569"
  };

  let activeGoal = null;
  let activeFlow = "all";
  let simTimer = null;
  let simSpeed = 1400;
  let simState = { nvId: 1, sc: "ok", step: -1, input: {} };

  function stopSim() {
    if (simTimer) {
      clearInterval(simTimer);
      simTimer = null;
    }
  }

  function showPop(e, html) {
    pop.innerHTML = html;
    pop.hidden = false;
    const x = Math.min(window.innerWidth - 420, Math.max(12, e.clientX + 14));
    const y = Math.min(window.innerHeight - 220, Math.max(12, e.clientY + 14));
    pop.style.left = x + "px";
    pop.style.top = y + "px";
  }

  function hidePop() {
    pop.hidden = true;
  }

  function setActiveTab(tabName) {
    document.querySelectorAll(".tab").forEach((a) => {
      a.classList.toggle("active", a.dataset.tab === tabName);
    });
    view.classList.toggle("wide", tabName === "mo-phong");
  }

  /* =========================================================
   * TAB 1: PHÂN TÍCH (#phan-tich)
   * ========================================================= */
  function renderAnalysis() {
    setActiveTab("phan-tich");
    stopSim();
    hidePop();

    const goalObj = activeGoal ? D.goals.find((g) => g.id === activeGoal) : null;

    view.innerHTML = `
      <div class="doclayout">
        <aside class="toc">
          <div class="toc-title">Mục lục</div>
          <div class="toc-list">
            <button class="toc-btn" data-jump="sec-goals">1. Mục tiêu</button>
            <button class="toc-btn" data-jump="sec-reqs">2. Yêu cầu</button>
            <button class="toc-btn" data-jump="sec-actors">3. Tác nhân</button>
            <button class="toc-btn" data-jump="sec-nvs">4. Các nghiệp vụ</button>
            <button class="toc-btn" data-jump="sec-specs">5. Quy ước kỹ thuật</button>
          </div>
        </aside>

        <article class="article">
          <section class="sec" id="sec-goals">
            <h2>1. Mục tiêu của hệ thống</h2>
            <p class="sec-lead">Nhấn vào một mục tiêu bên dưới để tô sáng các yêu cầu và nghiệp vụ tương ứng trong toàn trang.</p>
            <div class="goals-grid">
              ${D.goals
                .map(
                  (g) => `
                <button class="goalbtn" data-goal="${g.id}" aria-pressed="${activeGoal === g.id ? "true" : "false"}">
                  <span class="gid">${g.id}</span>
                  <div>
                    <strong>${escapeHtml(g.title)}</strong>
                    <span>${escapeHtml(g.desc)}</span>
                  </div>
                </button>`
                )
                .join("")}
            </div>
            ${
              goalObj
                ? `<div class="trace-note">
                    <span>Đang lọc theo <strong>${goalObj.id}</strong>: Yêu cầu <strong>${goalObj.reqs.join(", ")}</strong> → Nghiệp vụ <strong>${goalObj.nvs.map((n) => "NV" + n).join(", ")}</strong></span>
                    <button class="btn" id="clearGoalBtn">Bỏ lọc</button>
                  </div>`
                : ""
            }
          </section>

          <section class="sec" id="sec-reqs">
            <h2>2. Yêu cầu cần đạt</h2>
            <div class="tablewrap">
              <table>
                <thead>
                  <tr><th style="width:70px">Mã</th><th>Mô tả yêu cầu</th><th style="width:90px">Mục tiêu</th><th style="width:120px">Nghiệp vụ</th></tr>
                </thead>
                <tbody>
                  ${D.reqs
                    .map((r) => {
                      const hit = goalObj && goalObj.reqs.includes(r.id);
                      const dim = goalObj && !hit;
                      return `
                      <tr class="${hit ? "hit" : dim ? "dim" : ""}">
                        <td><strong>${r.id}</strong></td>
                        <td>${escapeHtml(r.text)}</td>
                        <td>${r.goals.map((g) => `<span class="tag">${g}</span>`).join("")}</td>
                        <td>${r.nvs.map((n) => `<a href="#quy-trinh/${n}">NV${n}</a>`).join(", ")}</td>
                      </tr>`;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          </section>

          <section class="sec" id="sec-actors">
            <h2>3. Tác nhân tham gia</h2>
            <div class="tablewrap">
              <table>
                <thead>
                  <tr><th style="width:190px">Tác nhân</th><th>Vai trò &amp; Trách nhiệm</th><th style="width:240px">Giao diện tiếp xúc</th></tr>
                </thead>
                <tbody>
                  ${D.actors
                    .map(
                      (a) => `
                    <tr>
                      <td><strong>${escapeHtml(a.name)}</strong></td>
                      <td>${escapeHtml(a.role)}</td>
                      <td><code>${escapeHtml(a.iface)}</code></td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </section>

          <section class="sec" id="sec-nvs">
            <h2>4. Các nghiệp vụ của hệ thống</h2>
            ${D.nvGroups
              .map(
                (grp) => `
              <h3>${escapeHtml(grp.group)}</h3>
              <div class="tablewrap">
                <table>
                  <thead>
                    <tr><th style="width:70px">Mã</th><th>Tên nghiệp vụ</th><th style="width:190px">Điều kiện</th><th style="width:170px">Xem chi tiết</th></tr>
                  </thead>
                  <tbody>
                    ${grp.items
                      .map((it) => {
                        const hit = goalObj && goalObj.nvs.includes(it.id);
                        const dim = goalObj && !hit;
                        return `
                        <tr class="${hit ? "hit" : dim ? "dim" : ""}">
                          <td><strong>NV${it.id}</strong></td>
                          <td>${escapeHtml(it.title)}</td>
                          <td><span class="tag" data-proto="${it.proto}">${escapeHtml(it.cond)}</span></td>
                          <td>
                            <div class="nv-links">
                              <a href="#quy-trinh/${it.id}">Quy trình</a>
                              <span>·</span>
                              <a href="#nv${it.id}">Mô phỏng</a>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
              )
              .join("")}
          </section>

          <section class="sec" id="sec-specs">
            <h2>5. Quy ước kỹ thuật</h2>
            <h3>5.1. Khung truyền UART (9600 baud · Uno D10/D11 ↔ ESP D5/D6)</h3>
            <div class="tablewrap">
              <table>
                <thead><tr><th style="width:150px">Chiều</th><th style="width:320px">Định dạng</th><th>Ý nghĩa</th></tr></thead>
                <tbody>
                  ${D.specs.uart
                    .map(
                      (u) => `
                    <tr>
                      <td><span class="tag" data-proto="uart">${escapeHtml(u.dir)}</span></td>
                      <td><code>${escapeHtml(u.frame)}</code></td>
                      <td>${escapeHtml(u.desc)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>

            <h3>5.2. Topic MQTT (broker.hivemq.com:1883)</h3>
            <div class="tablewrap">
              <table>
                <thead><tr><th style="width:240px">Topic</th><th style="width:150px">Chiều</th><th style="width:90px">Retained</th><th>Payload mẫu</th></tr></thead>
                <tbody>
                  ${D.specs.mqtt
                    .map(
                      (m) => `
                    <tr>
                      <td><code>${escapeHtml(m.topic)}</code></td>
                      <td><span class="tag" data-proto="mqtt">${escapeHtml(m.dir)}</span></td>
                      <td><code>${m.retained}</code></td>
                      <td><code>${escapeHtml(m.payload)}</code></td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>

            <h3>5.3. Hằng số &amp; Ngưỡng an toàn</h3>
            <div class="tablewrap">
              <table>
                <thead><tr><th style="width:220px">Hằng số</th><th style="width:180px">Giá trị</th><th>Vai trò</th></tr></thead>
                <tbody>
                  ${D.specs.constants
                    .map(
                      (c) => `
                    <tr>
                      <td><code>${escapeHtml(c.name)}</code></td>
                      <td><strong>${escapeHtml(c.val)}</strong></td>
                      <td>${escapeHtml(c.note)}</td>
                    </tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </section>
        </article>
      </div>
    `;

    view.querySelectorAll(".toc-btn").forEach((b) => {
      b.onclick = () => document.getElementById(b.dataset.jump)?.scrollIntoView({ behavior: "smooth" });
    });
    view.querySelectorAll(".goalbtn").forEach((b) => {
      b.onclick = () => {
        activeGoal = activeGoal === b.dataset.goal ? null : b.dataset.goal;
        renderAnalysis();
      };
    });
    const clr = document.getElementById("clearGoalBtn");
    if (clr) clr.onclick = () => { activeGoal = null; renderAnalysis(); };
  }

  /* =========================================================
   * TAB 2: MÔ HÌNH HỆ THỐNG (#mo-hinh)
   * ========================================================= */
  function renderModel() {
    setActiveTab("mo-hinh");
    stopSim();
    hidePop();

    const flow = D.model.flows.find((f) => f.id === activeFlow) || D.model.flows[0];
    const isDimNode = (id) => flow.id !== "all" && !flow.nodes.includes(id);
    const isDimLink = (id) => flow.id !== "all" && !flow.links.includes(id);

    view.innerHTML = `
      <h2>Mô hình kiến trúc Hệ thống Tưới Cây IoT</h2>
      <p class="muted">Chọn luồng dữ liệu để làm nổi bật đường đi, hoặc rê chuột vào từng khối / đường nối để xem chi tiết kỹ thuật.</p>

      <div class="chips">
        ${D.model.flows
          .map(
            (f) =>
              `<button class="chip ${f.id === activeFlow ? "active" : ""}" data-flow="${f.id}">${escapeHtml(f.label)}</button>`
          )
          .join("")}
      </div>

      <div class="flow-desc">${escapeHtml(flow.desc)}</div>

      <div class="modelbox">
        <svg viewBox="0 0 1080 340" role="img" aria-label="Sơ đồ kiến trúc hệ thống Tưới Cây IoT">
          <!-- 3 vùng -->
          <rect x="14" y="16" width="540" height="308" rx="10" fill="#fafbfc" stroke="#cfd6e0" stroke-dasharray="6 4"/>
          <text x="28" y="38" font-size="13" font-weight="700" fill="#55607a">TẠI VƯỜN / TỦ MẠCH (PHẦN CỨNG)</text>

          <rect x="576" y="16" width="250" height="308" rx="10" fill="#fafbfc" stroke="#cfd6e0" stroke-dasharray="6 4"/>
          <text x="590" y="38" font-size="13" font-weight="700" fill="#55607a">TRÊN INTERNET / SERVER</text>

          <rect x="848" y="16" width="218" height="308" rx="10" fill="#fafbfc" stroke="#cfd6e0" stroke-dasharray="6 4"/>
          <text x="862" y="38" font-size="13" font-weight="700" fill="#55607a">PHÍA NGƯỜI DÙNG</text>

          <!-- Links -->
          <g class="mlink ${isDimLink("gpio") ? "dim" : ""}" data-link="gpio">
            <line x1="175" y1="150" x2="225" y2="150" stroke="${PROTO_COLOR.gpio}" stroke-width="3.5"/>
            <text x="200" y="138" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PROTO_COLOR.gpio}">GPIO</text>
          </g>
          <g class="mlink ${isDimLink("uart") ? "dim" : ""}" data-link="uart">
            <line x1="365" y1="150" x2="415" y2="150" stroke="${PROTO_COLOR.uart}" stroke-width="3.5"/>
            <text x="390" y="138" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PROTO_COLOR.uart}">UART</text>
          </g>
          <g class="mlink ${isDimLink("mqtt") ? "dim" : ""}" data-link="mqtt">
            <path d="M 540 120 L 610 120" stroke="${PROTO_COLOR.mqtt}" stroke-width="3.5" fill="none"/>
            <path d="M 700 155 L 700 205" stroke="${PROTO_COLOR.mqtt}" stroke-width="3.5" fill="none"/>
            <text x="575" y="108" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PROTO_COLOR.mqtt}">MQTT</text>
          </g>
          <g class="mlink ${isDimLink("ws") ? "dim" : ""}" data-link="ws">
            <line x1="795" y1="245" x2="875" y2="245" stroke="${PROTO_COLOR.ws}" stroke-width="3.5"/>
            <text x="835" y="233" text-anchor="middle" font-size="11.5" font-weight="700" fill="${PROTO_COLOR.ws}">WS</text>
          </g>

          <!-- Nodes -->
          ${svgNode("hw", 28, 105, 147, 90, "Cảm biến & Relay", "A0 · D7 · D8 · D2/D3", isDimNode("hw"))}
          ${svgNode("ar", 225, 105, 140, 90, "Arduino Uno", "EEPROM · DS1302", isDimNode("ar"))}
          ${svgNode("esp", 415, 105, 125, 90, "ESP8266", "LCD 16x2 · WiFi", isDimNode("esp"))}
          ${svgNode("br", 610, 75, 185, 80, "HiveMQ Broker", "broker.hivemq.com", isDimNode("br"))}
          ${svgNode("be", 610, 205, 185, 80, "Node.js Server", "Express + WS + MQTT", isDimNode("be"))}
          ${svgNode("ui", 875, 200, 170, 90, "Giao diện Web", "public/index.html", isDimNode("ui"))}
        </svg>
      </div>

      <div class="legend">
        <span class="legend-item"><i class="legend-line" style="background:${PROTO_COLOR.gpio}"></i>GPIO / Analog (A0, D2-D8)</span>
        <span class="legend-item"><i class="legend-line" style="background:${PROTO_COLOR.uart}"></i>UART 9600 baud (D10-D11 ↔ D5-D6)</span>
        <span class="legend-item"><i class="legend-line" style="background:${PROTO_COLOR.mqtt}"></i>MQTT TCP (Port 1883)</span>
        <span class="legend-item"><i class="legend-line" style="background:${PROTO_COLOR.ws}"></i>WebSocket (ws:// / wss://)</span>
      </div>
    `;

    view.querySelectorAll(".chip").forEach((c) => {
      c.onclick = () => {
        activeFlow = c.dataset.flow;
        renderModel();
      };
    });

    view.querySelectorAll(".mnode").forEach((el) => {
      const info = D.model.nodes[el.dataset.node];
      el.onmousemove = (e) =>
        showPop(
          e,
          `<h4>${escapeHtml(info.title)}</h4>
           <div class="pop-sub">${escapeHtml(info.sub)}</div>
           <div>${escapeHtml(info.desc)}</div>
           <div style="margin-top:6px;font-size:12.5px;color:#55607a">Tham gia: ${info.nvs.map((n) => "NV" + n).join(", ")}</div>`
        );
      el.onmouseleave = hidePop;
    });

    view.querySelectorAll(".mlink").forEach((el) => {
      const info = D.model.links[el.dataset.link];
      el.onmousemove = (e) =>
        showPop(
          e,
          `<h4>${escapeHtml(info.title)}</h4>
           <div>${escapeHtml(info.desc)}</div>`
        );
      el.onmouseleave = hidePop;
    });
  }

  function svgNode(id, x, y, w, h, title, sub, dim) {
    return `
      <g class="mnode ${dim ? "dim" : ""}" data-node="${id}">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#ffffff" stroke="#8390a6" stroke-width="1.8"/>
        <text x="${x + w / 2}" y="${y + 38}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#172033">${escapeHtml(title)}</text>
        <text x="${x + w / 2}" y="${y + 58}" text-anchor="middle" font-size="11.5" fill="#55607a">${escapeHtml(sub)}</text>
      </g>`;
  }

  /* =========================================================
   * TAB 3: QUY TRÌNH (#quy-trinh/<N>)
   * ========================================================= */
  function renderFlowchart(nvId, scId) {
    setActiveTab("quy-trinh");
    stopSim();
    hidePop();

    const nv = window.SIM_NVS.find((x) => x.id === nvId) || window.SIM_NVS[0];
    const sc = scId && nv.scenarios.some((s) => s[0] === scId) ? scId : nv.scenarios[0][0];
    const input = {};
    (nv.inputs || []).forEach((f) => (input[f.id] = f.value));
    const steps = nv.steps({ input, sc });

    const LANES = [
      { id: "ui", label: "Giao diện Web" },
      { id: "be", label: "Node.js Server" },
      { id: "br", label: "HiveMQ Broker" },
      { id: "esp", label: "ESP8266 + LCD" },
      { id: "ar", label: "Arduino Uno" },
      { id: "hw", label: "Cảm biến / Relay" }
    ];
    const hasErr = steps.some((s) => s.err);
    const activeLanes = LANES.filter((l) => steps.some((s) => s.n === l.id));
    if (hasErr) activeLanes.push({ id: "__err", label: "Rẽ nhánh sự cố", isErr: true });

    const cols = activeLanes.length;
    const lesson = steps.find((s) => s.l)?.l;

    view.innerHTML = `
      <div class="bar">
        <label>Nghiệp vụ:
          <select id="flowNvSel">
            ${window.SIM_NVS.map((x) => `<option value="${x.id}" ${x.id === nv.id ? "selected" : ""}>NV${x.id}: ${escapeHtml(x.title)}</option>`).join("")}
          </select>
        </label>
        <div class="chips" style="margin:0">
          ${nv.scenarios
            .map(
              ([id, lbl]) =>
                `<button class="chip ${id === sc ? "active" : ""}" data-sc="${id}">${escapeHtml(lbl)}</button>`
            )
            .join("")}
        </div>
        <a href="#nv${nv.id}/${sc}/0" class="btn btn-dark" style="margin-left:auto">Mở trong Mô phỏng →</a>
      </div>

      <dl class="meta-dl">
        <div><dt>Tác nhân</dt><dd>${escapeHtml(nv.actor)}</dd></div>
        <div><dt>Điều kiện</dt><dd>${escapeHtml(nv.cond)}</dd></div>
        <div><dt>Đáp ứng yêu cầu</dt><dd>${(nv.reqs || []).join(", ")}</dd></div>
        <div><dt>Số bước</dt><dd>${steps.length} bước</dd></div>
      </dl>

      <div class="flowbox">
        <div class="flowgrid" style="grid-template-columns: repeat(${cols}, minmax(155px, 1fr))">
          ${activeLanes
            .map((l) => `<div class="lane-head ${l.isErr ? "err-lane" : ""}">${escapeHtml(l.label)}</div>`)
            .join("")}

          ${steps
            .map((st, sIdx) => {
              const targetLane = st.err ? "__err" : st.n;
              return activeLanes
                .map((l, cIdx) => {
                  const isHere = l.id === targetLane;
                  const proto = st.out ? st.out[0] : "mem";
                  const protoText = st.move ? st.move[2] : st.out ? st.out[1] : "";
                  return `<div class="lane-cell ${cIdx % 2 ? "alt" : ""}">
                    ${
                      isHere
                        ? `<div class="step-card ${st.err ? "branch" : ""}" data-sidx="${sIdx}">
                            <div class="st-top"><span>Bước ${escapeHtml(st.id)}</span><span>${escapeHtml(st.fn || "")}</span></div>
                            <div class="st-title">${escapeHtml(st.t)}</div>
                            ${protoText ? `<span class="pill-proto" data-proto="${proto}">${escapeHtml(protoText)}</span>` : ""}
                          </div>`
                        : ""
                    }
                  </div>`;
                })
                .join("");
            })
            .join("")}
        </div>
      </div>

      ${lesson ? `<div class="lesson"><strong>💡 Điểm cần nhớ:</strong> ${escapeHtml(lesson)}</div>` : ""}
    `;

    document.getElementById("flowNvSel").onchange = (e) => {
      location.hash = `#quy-trinh/${e.target.value}`;
    };
    view.querySelectorAll(".chip").forEach((b) => {
      b.onclick = () => renderFlowchart(nv.id, b.dataset.sc);
    });
    view.querySelectorAll(".step-card").forEach((card) => {
      const idx = Number(card.dataset.sidx);
      const st = steps[idx];
      card.onmousemove = (e) =>
        showPop(
          e,
          `<h4>Bước ${escapeHtml(st.id)}: ${escapeHtml(st.t)}</h4>
           <div class="pop-sub">${escapeHtml(st.by)} · Nhấn để mở trong Mô phỏng</div>
           <div>${escapeHtml(st.d)}</div>
           ${st.out ? `<pre>${escapeHtml(st.out[2])}</pre>` : ""}`
        );
      card.onmouseleave = hidePop;
      card.onclick = () => {
        hidePop();
        location.hash = `#nv${nv.id}/${sc}/${idx}`;
      };
    });
  }

  /* =========================================================
   * TAB 4: MÔ PHỎNG (#nv<N>/<sc>/<step>)
   * ========================================================= */
  function renderSim(nvId, scId, stepArg) {
    setActiveTab("mo-phong");
    hidePop();

    const nv = window.SIM_NVS.find((x) => x.id === nvId) || window.SIM_NVS[0];
    if (simState.nvId !== nv.id) {
      simState = { nvId: nv.id, sc: nv.scenarios[0][0], step: -1, input: {} };
      (nv.inputs || []).forEach((f) => (simState.input[f.id] = f.value));
    }
    if (scId && nv.scenarios.some((s) => s[0] === scId)) simState.sc = scId;
    if (stepArg !== undefined && !Number.isNaN(Number(stepArg))) simState.step = Number(stepArg);

    const steps = nv.steps({ input: simState.input, sc: simState.sc });
    if (simState.step >= steps.length) simState.step = steps.length - 1;

    const prevState = { hw: "--", ar: "--", esp: "--", br: "--", be: "--", ui: "--", cut: [], ...nv.init({ input: simState.input, sc: simState.sc }) };
    const state = { ...prevState };
    for (let i = 0; i <= simState.step && i < steps.length; i++) {
      if (i === simState.step) Object.assign(prevState, state);
      if (steps[i].set) Object.assign(state, steps[i].set);
    }

    const step = simState.step >= 0 ? steps[simState.step] : null;

    view.innerHTML = `
      <div class="bar">
        <label>Nghiệp vụ:
          <select id="simNvSel">
            ${window.SIM_NVS.map((x) => `<option value="${x.id}" ${x.id === nv.id ? "selected" : ""}>NV${x.id}: ${escapeHtml(x.title)}</option>`).join("")}
          </select>
        </label>
        ${(nv.inputs || [])
          .map((f) => {
            if (f.options) {
              return `<label>${escapeHtml(f.label)}:
                <select class="sim-inp" data-id="${f.id}">
                  ${f.options.map(([v, l]) => `<option value="${v}" ${String(simState.input[f.id]) === String(v) ? "selected" : ""}>${escapeHtml(l)}</option>`).join("")}
                </select>
              </label>`;
            }
            return `<label>${escapeHtml(f.label)}:
              <input class="sim-inp" data-id="${f.id}" type="number" min="${f.min}" max="${f.max}" step="${f.step}" value="${simState.input[f.id]}" style="width:82px" />
            </label>`;
          })
          .join("")}
        <label>Tình huống:
          <select id="simScSel">
            ${nv.scenarios.map(([id, lbl]) => `<option value="${id}" ${id === simState.sc ? "selected" : ""}>${escapeHtml(lbl)}</option>`).join("")}
          </select>
        </label>
        <a href="#quy-trinh/${nv.id}/${simState.sc}" style="margin-left:auto;font-weight:600;font-size:14px">Xem quy trình ↗</a>
      </div>

      <div class="sim">
        <div class="sim-left">
          <div class="panel diagram">
            ${renderSimSvg(state, step)}
          </div>

          <div class="panel">
            <div class="controls">
              <button class="btn" id="btnFirst" ${simState.step < 0 ? "disabled" : ""}>Về đầu</button>
              <button class="btn" id="btnPrev" ${simState.step < 0 ? "disabled" : ""}>◀ Lùi</button>
              <button class="btn btn-dark" id="btnPlay">${simTimer ? "⏸ Tạm dừng" : "▶ Chạy"}</button>
              <button class="btn" id="btnNext" ${simState.step >= steps.length - 1 ? "disabled" : ""}>Tiếp ▶</button>
              <label style="margin-left:auto;font-size:13px;color:var(--muted);font-weight:600">Tốc độ:
                <select id="simSpeedSel" style="padding:4px 8px;border:1px solid var(--line-strong);border-radius:6px">
                  <option value="2200" ${simSpeed === 2200 ? "selected" : ""}>Chậm</option>
                  <option value="1400" ${simSpeed === 1400 ? "selected" : ""}>Vừa</option>
                  <option value="750" ${simSpeed === 750 ? "selected" : ""}>Nhanh</option>
                </select>
              </label>
            </div>
            <div class="timeline">
              ${steps
                .map((s, idx) => {
                  const cls = idx === simState.step ? (s.err ? "err" : "now") : idx < simState.step ? "done" : "";
                  return `<button class="tbtn ${cls}" data-step="${idx}">${escapeHtml(s.id)}</button>`;
                })
                .join("")}
            </div>
          </div>

          <div class="panel explain">
            ${
              step
                ? `<div class="explain-head">
                    <h3>Bước ${escapeHtml(step.id)}/${steps.length}: ${escapeHtml(step.t)}</h3>
                    <span class="muted">${escapeHtml(step.by)}</span>
                  </div>
                  <p style="margin:0 0 8px">${escapeHtml(step.d)}</p>
                  ${step.l ? `<div class="lesson"><strong>💡 Ghi chú:</strong> ${escapeHtml(step.l)}</div>` : ""}`
                : `<div class="explain-head">
                    <h3>${escapeHtml(nv.title)}</h3>
                    <span class="muted">${steps.length} bước</span>
                  </div>
                  <p style="margin:0">${escapeHtml(nv.intro)} Nhấn <strong>Tiếp ▶</strong> (hoặc phím <code>→</code>) để bắt đầu.</p>`
            }
            ${
              nv.truth
                ? `<div class="truth-strip">
                    ${nv.truth[1]
                      .map(([lbl, fn]) => {
                        const vNow = fn(state);
                        const vPrev = fn(prevState);
                        const changed = simState.step >= 0 && vNow !== vPrev;
                        return `<div class="truth-cell ${changed ? "changed" : ""}"><span>${escapeHtml(lbl)}</span><strong>${escapeHtml(vNow)}</strong></div>`;
                      })
                      .join("")}
                  </div>`
                : ""
            }
          </div>
        </div>

        <div class="sim-right">
          <div class="panel">
            ${renderCodeHtml(nv, step)}
          </div>

          ${
            step && (step.in || step.out)
              ? `<div class="panel">
                  <div class="flow-io">
                    ${renderIoCard("Vào", step.in)}
                    <div class="flow-arrow">→</div>
                    ${renderIoCard("Ra", step.out)}
                  </div>
                </div>`
              : ""
          }

          <div class="panel">
            <div style="font-size:13.5px;font-weight:700;margin-bottom:6px">Biến tại bước hiện tại</div>
            ${
              step && step.v && Object.keys(step.v).length
                ? `<table class="vars-table">
                    ${Object.entries(step.v)
                      .map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`)
                      .join("")}
                  </table>`
                : `<div class="muted">Chưa có biến được theo dõi ở bước này.</div>`
            }
          </div>
        </div>
      </div>
    `;

    // Bind events
    document.getElementById("simNvSel").onchange = (e) => {
      stopSim();
      location.hash = `#nv${e.target.value}`;
    };
    document.getElementById("simScSel").onchange = (e) => {
      stopSim();
      simState.sc = e.target.value;
      simState.step = -1;
      renderSim(nv.id);
    };
    view.querySelectorAll(".sim-inp").forEach((inp) => {
      inp.onchange = () => {
        stopSim();
        simState.input[inp.dataset.id] = inp.type === "number" ? Number(inp.value) : inp.value;
        simState.step = -1;
        renderSim(nv.id);
      };
    });
    document.getElementById("btnFirst").onclick = () => { stopSim(); simState.step = -1; renderSim(nv.id); };
    document.getElementById("btnPrev").onclick = () => { stopSim(); if (simState.step >= 0) { simState.step--; renderSim(nv.id); } };
    document.getElementById("btnNext").onclick = () => { stopSim(); if (simState.step < steps.length - 1) { simState.step++; renderSim(nv.id); } };
    document.getElementById("btnPlay").onclick = () => {
      if (simTimer) {
        stopSim();
        renderSim(nv.id);
        return;
      }
      if (simState.step >= steps.length - 1) simState.step = -1;
      simTimer = setInterval(() => {
        const curSteps = nv.steps({ input: simState.input, sc: simState.sc });
        if (simState.step < curSteps.length - 1) {
          simState.step++;
          renderSim(nv.id);
        } else {
          stopSim();
          renderSim(nv.id);
        }
      }, simSpeed);
      renderSim(nv.id);
    };
    document.getElementById("simSpeedSel").onchange = (e) => {
      simSpeed = Number(e.target.value);
      if (simTimer) {
        stopSim();
        document.getElementById("btnPlay").click();
      }
    };
    view.querySelectorAll(".tbtn").forEach((b) => {
      b.onclick = () => { stopSim(); simState.step = Number(b.dataset.step); renderSim(nv.id); };
    });

    const hlLine = view.querySelector(".cline.hl, .cline.hl-err");
    if (hlLine) hlLine.scrollIntoView({ block: "nearest" });
  }

  function renderIoCard(dir, tuple) {
    if (!tuple) return `<div class="io-card"><div class="io-lbl">${dir}</div><pre>--</pre></div>`;
    const [proto, label, val] = tuple;
    const color = PROTO_COLOR[proto] || PROTO_COLOR.mem;
    return `
      <div class="io-card" style="border-color:${color}">
        <div class="io-lbl" style="color:${color}">${dir} · ${escapeHtml(label)}</div>
        <pre>${escapeHtml(val)}</pre>
      </div>`;
  }

  function renderCodeHtml(nv, step) {
    if (!step || !step.fn || !window.SIM_CODES[step.fn]) {
      return `
        <div class="codehead">
          <strong>Mã nguồn dự án</strong>
          <span class="caller">Chọn bước để xem dòng code tương ứng</span>
        </div>
        <pre class="codepre"><div class="cline"><span class="cln">·</span><span>Nhấn "Tiếp ▶" để bắt đầu theo dõi từng dòng code.</span></div></pre>`;
    }
    const [fileTitle, rawCode, label] = window.SIM_CODES[step.fn];
    const lines = parseCodeBlock(rawCode);
    const hlTag = step.hl || `${nv.id}.${step.id}`;
    return `
      <div class="codehead">
        <strong>${escapeHtml(fileTitle)}</strong>
        <span class="caller">${escapeHtml(label || step.fn + "()")}</span>
      </div>
      <pre class="codepre">${lines
        .map((ln, idx) => {
          const hit = ln.tags.includes(hlTag);
          const cls = hit ? (step.err ? "cline hl-err" : "cline hl") : "cline";
          return `<div class="${cls}"><span class="cln">${idx + 1}</span><span>${highlightSyntax(ln.text)}</span></div>`;
        })
        .join("")}</pre>`;
  }

  function renderSimSvg(state, step) {
    const pos = {
      hw: [15, 25, 195, 76, "Cảm biến & Relay", state.hw],
      ar: [265, 25, 195, 76, "Arduino Uno", state.ar],
      esp: [515, 25, 195, 76, "ESP8266 + LCD", state.esp],
      br: [515, 145, 195, 76, "HiveMQ Broker", state.br],
      be: [265, 145, 195, 76, "Node.js Server", state.be],
      ui: [15, 145, 195, 76, "Web UI", state.ui]
    };

    const links = [
      ["gpio", 210, 63, 265, 63, "GPIO"],
      ["uart", 460, 63, 515, 63, "UART"],
      ["mqtt", 612, 101, 612, 145, "MQTT"],
      ["mqtt", 515, 183, 460, 183, "MQTT"],
      ["ws", 265, 183, 210, 183, "WS"]
    ];

    const pktCoords = {
      gpio: [237, 46],
      uart: [487, 46],
      mqtt: [560, 130],
      ws: [237, 166]
    };

    const cutSet = new Set(state.cut || []);
    const activeNode = step ? step.n : null;

    let pktHtml = "";
    if (step && step.move && pktCoords[step.move[0]]) {
      const [lk, , text] = step.move;
      const [px, py] = pktCoords[lk];
      const fill = step.err ? "#b42318" : PROTO_COLOR[lk] || "#172033";
      const lbl = (text || "").slice(0, 22);
      pktHtml = `
        <g id="packet">
          <rect x="${px - 62}" y="${py - 12}" width="124" height="22" rx="11" fill="${fill}"/>
          <text x="${px}" y="${py + 3}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${escapeHtml(lbl)}</text>
        </g>`;
    }

    return `
      <svg viewBox="0 0 725 240" role="img" aria-label="Sơ đồ mô phỏng trực quan">
        ${links
          .map(([id, x1, y1, x2, y2, lbl]) => {
            const isCut = cutSet.has(id);
            const col = isCut ? "#b42318" : PROTO_COLOR[id];
            return `
              <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="3" ${isCut ? 'stroke-dasharray="5 5"' : ""}/>
              <text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${col}">${lbl}</text>`;
          })
          .join("")}

        ${Object.entries(pos)
          .map(([id, [x, y, w, h, title, sub]]) => {
            const isAct = activeNode === id;
            const dim = activeNode && !isAct ? 0.45 : 1;
            const stroke = isAct ? (step.err ? "#b42318" : "#172033") : "#8390a6";
            const sw = isAct ? 3.5 : 1.5;
            const fill = isAct && step.err ? "#fdecea" : "#ffffff";
            return `
              <g style="opacity:${dim}">
                <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
                <text x="${x + 12}" y="${y + 24}" font-size="13" font-weight="700" fill="#172033">${escapeHtml(title)}</text>
                <text x="${x + 12}" y="${y + 46}" font-size="11.5" font-family="var(--mono)" fill="#55607a">${escapeHtml(String(sub).slice(0, 26))}</text>
              </g>`;
          })
          .join("")}

        ${pktHtml}
      </svg>`;
  }

  /* =========================================================
   * ROUTER & KEYBOARD SHORTCUTS
   * ========================================================= */
  function route() {
    const h = (location.hash || "#phan-tich").slice(1);
    if (h === "phan-tich") return renderAnalysis();
    if (h === "mo-hinh") return renderModel();
    if (h.startsWith("quy-trinh")) {
      const [, id, sc] = h.split("/");
      return renderFlowchart(Number(id) || 1, sc);
    }
    const m = h.match(/^nv(\d+)(?:\/([^/]+))?(?:\/(-?\d+))?$/);
    if (m) return renderSim(Number(m[1]), m[2], m[3]);
    renderAnalysis();
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("keydown", (e) => {
    if (!location.hash.startsWith("#nv")) return;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      document.getElementById("btnNext")?.click();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      document.getElementById("btnPrev")?.click();
    } else if (e.key === " ") {
      e.preventDefault();
      document.getElementById("btnPlay")?.click();
    }
  });

  route();
})();
