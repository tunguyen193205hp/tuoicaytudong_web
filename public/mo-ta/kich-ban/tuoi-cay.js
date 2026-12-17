/* Dữ liệu phân tích, mô hình, quy trình và mô phỏng cho dự án Hệ thống Tưới Cây IoT */
window.SITE_DATA = {
  goals: [
    {
      id: "G1",
      title: "Tưới cây tự động theo độ ẩm đất thực tế",
      desc: "Đọc cảm biến A0 định kỳ không chặn, chống ăn mòn điện cực và tránh úng rễ nhờ thời gian nghỉ 5 phút.",
      reqs: ["R1", "R2"],
      nvs: [1, 4]
    },
    {
      id: "G2",
      title: "Theo dõi trạng thái & độ ẩm từ xa theo thời gian thực",
      desc: "Truyền telemetry từ Arduino qua ESP8266, HiveMQ và Node.js Server tới trình duyệt qua WebSocket.",
      reqs: ["R3", "R4"],
      nvs: [2]
    },
    {
      id: "G3",
      title: "Điều khiển chế độ và máy bơm từ xa an toàn",
      desc: "Chuyển AUTO/MANUAL, bật/tắt bơm từ Web UI, chỉ cho phép tưới tay khi ở chế độ MANUAL.",
      reqs: ["R5"],
      nvs: [3]
    },
    {
      id: "G4",
      title: "Cấu hình linh hoạt & lưu bền vững khi mất điện",
      desc: "Cho phép đổi chu kỳ đo, ngưỡng tưới, thời lượng bơm qua lệnh SET và ghi EEPROM có kiểm tra thay đổi.",
      reqs: ["R6"],
      nvs: [4]
    },
    {
      id: "G5",
      title: "Hoạt động độc lập tại chỗ khi mất mạng WiFi",
      desc: "Nút nhấn cứng D2/D3 chống dội phím 25ms, đồng hồ DS1302 giữ giờ và LCD 16x2 hiển thị trực tiếp.",
      reqs: ["R7"],
      nvs: [5]
    }
  ],

  reqs: [
    { id: "R1", text: "Đo độ ẩm đất (0–100%), phát hiện đứt dây (raw < 5 → -1) và cấp nguồn D7 chỉ lúc đo.", goals: ["G1"], nvs: [1] },
    { id: "R2", text: "Tự động bật relay D8 (mức LOW) khi độ ẩm < ngưỡng, chạy đúng durationSec và nghỉ tối thiểu 5 phút (MIN_GAP_MS).", goals: ["G1"], nvs: [1] },
    { id: "R3", text: "ESP8266 lọc nhiễu SOIL_DEADBAND = 2% và gửi heartbeat 30s lên topic retained vinh_iot_2026/tuoicay/status.", goals: ["G2"], nvs: [2] },
    { id: "R4", text: "Node.js Server lắng nghe MQTT, lọc hasMeaningfulChange() và đẩy gói state qua WebSocket tới Web UI.", goals: ["G2"], nvs: [2] },
    { id: "R5", text: "Web UI gửi lệnh MODE:1/0, WATER:1/STOP:1 qua WebSocket → MQTT → UART (gửi 2 lần chống mất byte).", goals: ["G3"], nvs: [3] },
    { id: "R6", text: "Arduino ràng buộc tham số SET:<I>,<S>,<D> trong miền an toàn và chỉ ghi EEPROM khi có thay đổi.", goals: ["G4"], nvs: [4] },
    { id: "R7", text: "Hỗ trợ nút nhấn cứng D2/D3 (debounce 25ms) và đồng bộ thời gian thực DS1302 qua lệnh TIME:<epoch>.", goals: ["G5"], nvs: [5] }
  ],

  actors: [
    { name: "Người dùng (Web)", role: "Theo dõi độ ẩm, trạng thái Uno Online/Offline, đổi chế độ AUTO/MANUAL và bật/tắt bơm từ xa.", iface: "Web UI (public/index.html) qua WebSocket" },
    { name: "Người vận hành tại chỗ", role: "Quan sát LCD 16x2, bấm nút cứng D2 (đổi chế độ) hoặc D3 (tưới tay) ngay tại tủ mạch.", iface: "LCD I2C 0x27/0x3F & Nút nhấn D2, D3" },
    { name: "Quản trị / Cấu hình", role: "Cập nhật chu kỳ đo, ngưỡng ẩm, thời gian bơm (SET:) và đồng bộ đồng hồ RTC (TIME:).", iface: "Topic MQTT vinh_iot_2026/tuoicay/cmd" },
    { name: "Hệ thống (Arduino + ESP + Server)", role: "Tự động đo đất mỗi intervalSec, lọc deadband, phát heartbeat 30s và duy trì trạng thái.", iface: "UART 9600, HiveMQ Broker, Express/WS" }
  ],

  nvGroups: [
    {
      group: "Vận hành tự động & Giám sát",
      items: [
        { id: 1, title: "Đọc độ ẩm đất & Tưới tự động (AUTO)", cond: "autoMode = true", proto: "gpio" },
        { id: 2, title: "Truyền Telemetry & Lọc Deadband lên Web", cond: "WiFi + HiveMQ kết nối", proto: "mqtt" }
      ]
    },
    {
      group: "Điều khiển & Cấu hình",
      items: [
        { id: 3, title: "Điều khiển Chế độ & Bơm Thủ công từ Web", cond: "WebSocket + MQTT mở", proto: "ws" },
        { id: 4, title: "Cập nhật Cấu hình Ngưỡng & Lưu EEPROM (SET:I,S,D)", cond: "Arduino hoạt động", proto: "uart" },
        { id: 5, title: "Nút nhấn cứng tại chỗ & Đồng bộ RTC DS1302", cond: "Nút D2/D3 hoặc lệnh TIME", proto: "gpio" }
      ]
    }
  ],

  specs: {
    uart: [
      { dir: "Uno → ESP8266", frame: "M:%d,P:%d,H:%d,T:%lu,I:%lu,S:%u,D:%u,R:%u", desc: "Gửi mỗi 1s (hoặc ngay khi đổi trạng thái): Mode, Pump, Soil, Epoch, Interval, Threshold, Duration, Remain." },
      { dir: "ESP8266 → Uno", frame: "MODE:1 | MODE:0 | WATER:1 | STOP:1", desc: "Lệnh điều khiển chế độ và máy bơm (ESP gửi 2 lần cách 60ms)." },
      { dir: "ESP8266 → Uno", frame: "SET:<interval>,<thr>,<dur>", desc: "Cập nhật cấu hình [10..86400], [5..95], [1..600] và lưu EEPROM." },
      { dir: "ESP8266 → Uno", frame: "TIME:<epoch>", desc: "Đồng bộ thời gian thực DS1302 (yêu cầu epoch > 946684800)." }
    ],
    mqtt: [
      { topic: "vinh_iot_2026/tuoicay/status", dir: "ESP8266 → Server", retained: "true", payload: '{"online":1,"auto":1,"pump":0,"soil":37,"thr":40,"interval":60,"dur":10,"remain":0}' },
      { topic: "vinh_iot_2026/tuoicay/cmd", dir: "Server → ESP8266", retained: "false", payload: "MODE:1 / MODE:0 / WATER:1 / STOP:1 / SET:... / TIME:..." }
    ],
    constants: [
      { name: "SOIL_RAW_DRY / WET", val: "800 / 350", note: "raw < 5 trả về -1 (ERR)" },
      { name: "MIN_GAP_MS", val: "300.000 ms (5 phút)", note: "Khoảng nghỉ tối thiểu giữa 2 lần tưới tự động" },
      { name: "SOIL_DEADBAND", val: "2%", note: "Lọc nhiễu trước khi publish MQTT & broadcast WebSocket" },
      { name: "HEARTBEAT_INTERVAL_MS", val: "30.000 ms", note: "Gửi định kỳ lên MQTT dù giá trị không đổi" },
      { name: "unoOnline() timeout", val: "10.000 ms", note: "Quá 10s không có UART → online = 0, LCD báo Mat ket noi Uno" }
    ]
  },

  model: {
    flows: [
      { id: "all", label: "Toàn bộ", desc: "Toàn bộ 6 thành phần phần cứng, firmware và máy chủ trong hệ thống Tưới Cây IoT." },
      { id: "auto", label: "Tưới tự động (NV1)", desc: "Arduino đọc cảm biến A0 (cấp nguồn D7), so sánh ngưỡng và kích relay D8.", nodes: ["hw", "ar"], links: ["gpio"] },
      { id: "telemetry", label: "Telemetry lên Web (NV2)", desc: "Arduino → UART 9600 → ESP8266 (LCD + Deadband) → HiveMQ → Node.js Server → WebSocket → Web UI.", nodes: ["hw", "ar", "esp", "br", "be", "ui"], links: ["gpio", "uart", "mqtt", "ws"] },
      { id: "cmd", label: "Điều khiển từ Web (NV3, NV4)", desc: "Web UI → WebSocket → Node.js Server → HiveMQ → ESP8266 → UART (x2) → Arduino.", nodes: ["ui", "be", "br", "esp", "ar", "hw"], links: ["ws", "mqtt", "uart", "gpio"] },
      { id: "local", label: "Nút cứng & RTC (NV5)", desc: "Thao tác tại chỗ bằng nút D2/D3 (debounce 25ms) và đồng hồ DS1302.", nodes: ["hw", "ar", "esp"], links: ["gpio", "uart"] }
    ],
    nodes: {
      hw: { title: "Cảm biến & Relay & Nút nhấn", sub: "A0, D7, D8, D2-D3, DS1302", desc: "Cảm biến độ ẩm đất (A0/D7), Relay kích mức LOW (D8), 2 nút nhấn INPUT_PULLUP (D2, D3) và module thời gian thực DS1302 (D4-D6).", nvs: [1, 3, 5] },
      ar: { title: "Arduino Uno", sub: "tuoi_cay_uno12-11.ino", desc: "Điều phối tưới tự động, đếm ngược bơm, chống dội phím, lưu cấu hình EEPROM (MAGIC 0xA55A) và giao tiếp UART 9600 với ESP8266.", nvs: [1, 2, 3, 4, 5] },
      esp: { title: "ESP8266 + LCD I2C", sub: "tuoi_cay_esp8266_debug.ino", desc: "Kết nối WiFi (OVinh), hiển thị LCD 16x2 (0x27/0x3F), lọc deadband 2%, phát heartbeat 30s lên HiveMQ và chuyển tiếp lệnh xuống Uno.", nvs: [2, 3, 4, 5] },
      br: { title: "HiveMQ Public Broker", sub: "broker.hivemq.com:1883", desc: "Trung gian MQTT cho 2 topic: vinh_iot_2026/tuoicay/status (retained) và vinh_iot_2026/tuoicay/cmd.", nvs: [2, 3, 4] },
      be: { title: "Node.js Server", sub: "server.js (Express + ws + mqtt)", desc: "Lưu currentState, lọc hasMeaningfulChange(), cung cấp GET /api/status và đồng bộ 2 chiều với trình duyệt qua WebSocket.", nvs: [2, 3] },
      ui: { title: "Giao diện Web", sub: "public/index.html", desc: "Hiển thị độ ẩm, ngưỡng, trạng thái bơm, badge Uno Online/Offline và gửi lệnh MODE/WATER qua WebSocket.", nvs: [2, 3] }
    },
    links: {
      gpio: { title: "GPIO / Analog / 3-Wire", proto: "gpio", desc: "Đọc A0, cấp nguồn D7, kích Relay D8 (LOW = ON), đọc nút D2/D3 và giao tiếp DS1302." },
      uart: { title: "UART SoftwareSerial (9600 baud)", proto: "uart", desc: "Uno (D10/D11) ↔ ESP8266 (D5/D6). Truyền chuỗi M:...,P:...,H:... mỗi 1s và nhận lệnh MODE/WATER/STOP/SET/TIME." },
      mqtt: { title: "MQTT TCP (Port 1883)", proto: "mqtt", desc: "ESP8266 ↔ HiveMQ ↔ Node.js Server qua topic status (retained) và cmd." },
      ws: { title: "WebSocket (ws:// / wss://)", proto: "ws", desc: "Node.js Server ↔ Web UI đẩy gói { type: 'state', data } và nhận { type: 'cmd', command }." }
    }
  }
};

/* ===== MÃ NGUỒN CHI TIẾT CHO BỘ MÔ PHỎNG ===== */
addCode({
  unoLoop: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void loop() {
  uint32_t ms = millis();
  handleUartCommand();
  handleButtons();

  if (pumpOn && ms - pumpStartMs >= pumpRunMs) pumpStop();

  if (measureNow || ms - lastMeasure >= cfg.intervalSec * 1000UL) { §1.1
    measureNow = false;
    lastMeasure = ms;
    soilPct = readSoil(); §1.2
    autoCheck(); §1.3
    lastSend = 0;
  }

  if (ms - lastSend >= 1000) { §2.1
    lastSend = ms ? ms : 1;
    sendTelemetry(); §2.1
  }
}`, "loop()"],

  readSoil: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
int readSoil() {
  digitalWrite(PIN_SOIL_PWR, HIGH);  // cấp nguồn tạm chống ăn mòn §1.2
  delay(100);
  analogRead(PIN_SOIL_AO);
  long sum = 0;
  for (uint8_t i = 0; i < 8; i++) {
    sum += analogRead(PIN_SOIL_AO); §1.2
    delay(5);
  }
  digitalWrite(PIN_SOIL_PWR, LOW);
  int raw = sum / 8;
  if (raw < 5) return -1;            // đứt dây / lỗi cảm biến §1.err
  return constrain(map(raw, SOIL_RAW_DRY, SOIL_RAW_WET, 0, 100), 0, 100); §1.2
}`],

  autoCheck: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void autoCheck() {
  if (!autoMode || pumpOn || soilPct < 0) return; §1.err
  if (soilPct >= cfg.threshold) return; §1.wet
  if (hasWatered && millis() - lastWaterEnd < MIN_GAP_MS) return; §1.cool
  pumpStart(); §1.4
}`],

  pumpStart: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void pumpStart() {
  pumpRunMs = (uint32_t)cfg.durationSec * 1000UL;
  digitalWrite(PIN_RELAY, RELAY_ON); // mức LOW kích relay §1.4,3.5
  pumpOn = true; §1.4,3.5
  pumpStartMs = millis();
  lastSend = 0;                      // gửi telemetry ngay
}`],

  sendTelemetry: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void sendTelemetry() {
  uint16_t remain = 0;
  if (pumpOn) {
    uint32_t el = millis() - pumpStartMs;
    if (el < pumpRunMs) remain = (pumpRunMs - el + 999) / 1000;
  }
  unsigned long epoch = (unsigned long)rtc.GetDateTime().TotalSeconds() + 946684800UL;
  char line[72];
  snprintf(line, sizeof(line), "M:%d,P:%d,H:%d,T:%lu,I:%lu,S:%u,D:%u,R:%u", §2.1,4.5
           autoMode, pumpOn, soilPct, epoch, (unsigned long)cfg.intervalSec,
           cfg.threshold, cfg.durationSec, remain);
  esp.println(line); §2.1,4.5
}`],

  espUart: ["ESP8266 · tuoi_cay_esp8266_debug.ino", String.raw`
void parseTelemetry(const char *line) {
  int m, p, h;
  unsigned long t, i;
  unsigned int s, d, r;
  if (sscanf(line, "M:%d,P:%d,H:%d,T:%lu,I:%lu,S:%u,D:%u,R:%u", §2.2
             &m, &p, &h, &t, &i, &s, &d, &r) == 8) {
    autoMode = m; pump = p; soil = h;
    epoch = t; interval = i; thr = s; dur = d; remain = r;
    lastTelemetryMs = millis(); §2.2
    hasNewData = true;
  }
}`],

  espLcd: ["ESP8266 · tuoi_cay_esp8266_debug.ino", String.raw`
void updateLcd() {
  lastLcdMs = millis();
  if (!unoOnline()) { §2.unooff
    lcdShow("Mat ket noi Uno", "Kiem tra day Uno"); §2.unooff
    return;
  }
  // ... format HH:MM:SS + AUTO/MANUAL
  if (soil < 0) snprintf(l1, sizeof(l1), "Am: ERR  Bom:%-3s", pump ? "ON" : "OFF");
  else snprintf(l1, sizeof(l1), "Am:%3d%%  Bom:%-3s", soil, pump ? "ON" : "OFF"); §2.3
  lcdShow(l0, l1); §2.3
}`],

  espPublish: ["ESP8266 · tuoi_cay_esp8266_debug.ino", String.raw`
bool hasStateChangedForMqtt(int curOnline) {
  if (!hasPublishedOnce) return true;
  if (curOnline != lastPubOnline || autoMode != lastPubAuto || pump != lastPubPump) return true;
  if (thr != lastPubThr || interval != lastPubInterval || dur != lastPubDur) return true;
  if (!prevErr && !curErr && abs(soil - lastPubSoil) >= SOIL_DEADBAND) return true; §2.4,2.db
  return false; §2.db
}

void publishStatusMqtt() {
  if (!mqttClient.connected()) return;
  bool changed = hasNewData && hasStateChangedForMqtt(curOnline);
  bool heartbeatDue = (now - lastHeartbeatMs >= HEARTBEAT_INTERVAL_MS); §2.db
  if (!changed && !heartbeatDue) return; §2.db

  snprintf(json, sizeof(json),
    "{\"online\":%d,\"auto\":%d,\"pump\":%d,\"soil\":%d,\"thr\":%u,\"interval\":%lu,\"dur\":%u,\"remain\":%u}",
    curOnline, autoMode, pump, soil, thr, interval, dur, remain);
  mqttClient.publish(TOPIC_STATUS, json, true);  // retained = true §2.5
}`],

  serverMqtt: ["Backend · server.js", String.raw`
mqttClient.on('message', (topic, message) => {
  if (topic === TOPIC_STATUS) {
    const parsed = JSON.parse(message.toString()); §2.6
    const candidate = {
      ...currentState, ...parsed,
      updatedAt: new Date().toLocaleTimeString('vi-VN')
    };
    currentState = candidate; §2.6

    if (hasMeaningfulChange(lastBroadcastState, currentState)) { §2.6
      lastBroadcastState = { ...currentState };
      broadcastState(currentState); §2.7
    }
  }
});`],

  webWs: ["Web UI · public/index.html", String.raw`
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data); §2.8
  if (msg.type === 'state') {
    const d = msg.data;
    badge.textContent = d.online ? 'Uno Online' : 'Mất kết nối Uno'; §2.8
    setText('soilVal', d.soil >= 0 ? d.soil + '%' : 'ERR'); §2.8
    setText('thrVal', d.thr + '%');
    setText('modeVal', d.auto ? 'AUTO' : 'MANUAL');
    pumpEl.textContent = d.pump ? 'ON' : 'OFF'; §2.8
  }
};`],

  webCmd: ["Web UI · public/index.html", String.raw`
<button class="btn-auto" onclick="sendCmd('MODE:1')">AUTO</button>
<button class="btn-manual" onclick="sendCmd('MODE:0')">MANUAL</button>
<button class="btn-on" onclick="sendCmd('WATER:1')">BẬT BƠM</button>

function sendCmd(command) {
  if (ws.readyState === WebSocket.OPEN) { §3.1
    ws.send(JSON.stringify({ type: 'cmd', command })); §3.1
  }
}`],

  serverCmd: ["Backend · server.js", String.raw`
ws.on('message', (raw) => {
  const msg = JSON.parse(raw.toString()); §3.2
  if (msg.type === 'get_state') {
    sendStateToClient(ws, currentState);
    return;
  }
  if (msg.type === 'cmd' && typeof msg.command === 'string') { §3.2
    console.log('[WEB -> MQTT] Gui lenh:', msg.command);
    mqttClient.publish(TOPIC_CMD, msg.command); §3.2,3.brok
  }
});`],

  espCmd: ["ESP8266 · tuoi_cay_esp8266_debug.ino", String.raw`
void mqttCallback(char *topic, byte *payload, unsigned int length) {
  String msg;
  for (unsigned int i = 0; i < length; i++) msg += (char)payload[i];
  msg.trim();
  if (String(topic) == TOPIC_CMD && msg.length() > 0) { §3.3
    sendUnoCommand(msg.c_str()); §3.3
  }
}

void sendUnoCommand(const char *cmd) {
  uno.println(cmd); delay(60); uno.println(cmd); // gửi 2 lần chống mất byte §3.3
}`],

  unoCmd: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void processCommand(char *cmd) {
  if (!strncmp(cmd, "MODE:", 5)) {
    setMode(atoi(cmd + 5) == 1); §3.msw
  } else if (!strncmp(cmd, "WATER:", 6)) {
    if (atoi(cmd + 6) == 1) startWatering(); §3.4,3.auto
  } else if (!strncmp(cmd, "STOP:", 5)) {
    if (atoi(cmd + 5) == 1) pumpStop(); §3.4
  } else if (!strncmp(cmd, "SET:", 4)) {
    uint32_t newInterval = constrain(i, 10L, 86400L); §4.2,4.oor
    uint8_t  newThr      = constrain(t, 5L, 95L); §4.2,4.oor
    uint16_t newDur      = constrain(d, 1L, (long)MAX_PUMP_SEC); §4.2,4.oor
    if (newInterval != cfg.intervalSec || newThr != cfg.threshold || newDur != cfg.durationSec) { §4.3,4.same
      cfg.intervalSec = newInterval; cfg.threshold = newThr; cfg.durationSec = newDur;
      saveSettings(); §4.4
    }
  } else if (!strncmp(cmd, "TIME:", 5)) {
    uint32_t ep = strtoul(cmd + 5, NULL, 10); §5.t1
    if (ep > 946684800UL) rtc.SetDateTime(RtcDateTime(ep - 946684800UL)); §5.t2,5.tinv
  }
}`],

  unoModeWater: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void setMode(bool a) {
  if (a == autoMode) return;
  if (pumpOn) pumpStop();   // đổi chế độ thì tắt bơm ngay cho an toàn §3.msw
  autoMode = a;
  if (a) measureNow = true; // về AUTO thì đo lại ngay §3.msw
  lastSend = 0;
}

void startWatering() {
  if (!autoMode && !pumpOn) pumpStart(); §3.4,3.auto
}`],

  unoBtn: ["Arduino Uno · tuoi_cay_uno12-11.ino", String.raw`
void handleButtons() {
  for (uint8_t i = 0; i < 2; i++) {
    bool r = digitalRead(btn[i].pin);
    if (r != btn[i].last) { btn[i].last = r; btn[i].t = millis(); } §5.b1,5.bnc
    if (millis() - btn[i].t >= 25 && r != btn[i].stable) { §5.b2,5.bnc
      btn[i].stable = r;
      if (r == LOW) onButton(i); §5.b2
    }
  }
}

void onButton(uint8_t i) {
  if (i == 0) setMode(!autoMode);
  else { if (pumpOn) pumpStop(); else startWatering(); } §5.b3
}`]
});

/* ===== NV1 ===== */
addNV({
  id: 1,
  title: "Đọc độ ẩm đất & Tưới tự động (AUTO)",
  actor: "Arduino Uno (tự chạy)",
  cond: "autoMode = true",
  reqs: ["R1", "R2"],
  intro: "Arduino định kỳ cấp nguồn chân D7 để đọc cảm biến A0 (tránh ăn mòn điện cực), quy đổi phần trăm và quyết định bật relay máy bơm D8 nếu độ ẩm thấp hơn ngưỡng.",
  inputs: [
    { id: "soil", label: "Độ ẩm đất (%)", min: 0, max: 100, step: 1, value: 32 },
    { id: "thr", label: "Ngưỡng tưới (%)", min: 5, max: 95, step: 1, value: 40 },
    { id: "dur", label: "Thời lượng bơm (s)", min: 1, max: 600, step: 1, value: 10 }
  ],
  scenarios: [
    ["ok", "Đất khô → Tự tưới"],
    ["wet", "Đất đủ ẩm"],
    ["cooldown", "Đang trong thời gian nghỉ 5 phút"],
    ["err", "Lỗi cảm biến (đứt dây)"]
  ],
  init({ input, sc }) {
    const raw = sc === "err" ? 2 : Math.round(800 - (input.soil / 100) * (800 - 350));
    return {
      hw: sc === "err" ? "A0: raw=2 (đứt dây)" : `A0: raw=${raw} (~${input.soil}%)`,
      ar: `AUTO | Ngưỡng ${input.thr}% | Bơm OFF`,
      esp: "Chờ telemetry",
      br: "topic: status",
      be: "Chờ cập nhật",
      ui: "Chờ cập nhật",
      rawVal: raw,
      soilVar: "--",
      pumpVar: "OFF"
    };
  },
  truth: [
    "Trạng thái quyết định tưới trên Arduino",
    [
      ["ADC thô (A0)", (s) => String(s.rawVal)],
      ["Biến soilPct", (s) => s.soilVar],
      ["Máy bơm (D8)", (s) => s.pumpVar]
    ]
  ],
  steps({ input, sc }) {
    const soil = Number(input.soil);
    const thr = Number(input.thr);
    const dur = Number(input.dur);
    const raw = sc === "err" ? 2 : Math.round(800 - (soil / 100) * (800 - 350));

    const base = num([
      {
        n: "ar",
        fn: "unoLoop",
        by: "Arduino loop()",
        t: "Đến chu kỳ đo cảm biến",
        d: "Arduino kiểm tra millis() - lastMeasure >= cfg.intervalSec * 1000UL mà không dùng delay() dài, nhờ vậy vẫn đọc được nút nhấn và UART.",
        in: mem("millis() - lastMeasure >= intervalSec"),
        out: mem("Gọi readSoil()"),
        v: { "cfg.intervalSec": 60, autoMode: "true" }
      },
      {
        n: "hw",
        fn: "readSoil",
        by: "Arduino · readSoil()",
        t: "Cấp nguồn D7 và lấy mẫu ADC 8 lần",
        d: "Chân D7 chỉ bật HIGH trong ~140ms lúc đo để chống điện phân ăn mòn đầu đo đất. Đọc 8 lần chân A0 rồi lấy trung bình giảm nhiễu.",
        in: gpio("A0", `raw = ${raw}`),
        out: mem(sc === "err" ? "raw < 5 → soilPct = -1" : `map(${raw}, 800, 350, 0, 100) = ${soil}%`),
        move: ["gpio", 1, `raw=${raw}`],
        v: { raw, SOIL_RAW_DRY: 800, SOIL_RAW_WET: 350 },
        set: {
          soilVar: sc === "err" ? "-1 (ERR)" : `${soil}%`,
          ar: `soilPct=${sc === "err" ? -1 : soil}% | Bơm OFF`
        }
      },
      {
        n: "ar",
        fn: "autoCheck",
        by: "Arduino · autoCheck()",
        t: "Kiểm tra điều kiện tưới tự động",
        d: "Hàm kiểm tra lần lượt: đang ở AUTO, bơm chưa chạy, cảm biến không lỗi, độ ẩm < ngưỡng, và đã qua tối thiểu 5 phút (MIN_GAP_MS = 300000ms) từ lần tưới trước.",
        in: mem(`soilPct=${soil}%, thr=${thr}%`),
        out: mem("Thỏa mãn tất cả điều kiện → gọi pumpStart()"),
        v: { soilPct: soil, "cfg.threshold": thr, MIN_GAP_MS: "300000" }
      },
      {
        n: "hw",
        fn: "pumpStart",
        by: "Arduino · pumpStart()",
        t: "Kích Relay mức LOW bật máy bơm",
        d: "Chân D8 xuất mức LOW (RELAY_ON) để đóng relay. Thời gian chạy được hẹn bằng pumpRunMs = durationSec * 1000UL và đặt lastSend = 0 để báo lên ESP8266 ngay.",
        in: mem(`durationSec = ${dur}s`),
        out: gpio("D8", "RELAY_ON (LOW) → Bơm ON"),
        move: ["gpio", -1, "D8=LOW (ON)"],
        v: { pumpOn: "true", pumpRunMs: dur * 1000 },
        set: {
          hw: `Bơm ĐANG CHẠY (${dur}s)`,
          ar: `AUTO | soil=${soil}% | Bơm ON`,
          pumpVar: `ON (${dur}s)`
        },
        l: "Bơm sẽ tự tắt ở loop() khi millis() - pumpStartMs >= pumpRunMs, không bị kẹt bởi delay()."
      }
    ]);

    if (sc === "err") {
      base[1].hl = "1.err";
      base[1].err = true;
      return [
        base[0],
        base[1],
        {
          id: "3",
          hl: "1.err",
          err: true,
          n: "ar",
          fn: "autoCheck",
          by: "Arduino · autoCheck()",
          t: "Từ chối tưới vì soilPct < 0",
          d: "raw < 5 nghĩa là cảm biến bị đứt dây hoặc hở mạch. autoCheck() thoát ngay để tránh bơm tràn nước khi mất tín hiệu.",
          in: mem("soilPct = -1"),
          out: mem("return (giữ Bơm OFF)"),
          v: { raw: 2, soilPct: -1 },
          set: { pumpVar: "OFF (An toàn)" },
          l: "Chốt an toàn phần cứng: lỗi cảm biến không bao giờ kích hoạt bơm tự động."
        }
      ];
    }

    if (sc === "wet") {
      return [
        base[0],
        base[1],
        {
          id: "3",
          hl: "1.wet",
          n: "ar",
          fn: "autoCheck",
          by: "Arduino · autoCheck()",
          t: "Độ ẩm đạt ngưỡng → Không bật bơm",
          d: `Vì soilPct (${soil}%) >= cfg.threshold (${thr}%), đất đang đủ ẩm nên autoCheck() dừng lại.`,
          in: mem(`${soil}% >= ${thr}%`),
          out: mem("return (Bơm giữ OFF)"),
          v: { soilPct: soil, "cfg.threshold": thr },
          set: { pumpVar: "OFF (Đủ ẩm)" }
        }
      ];
    }

    if (sc === "cooldown") {
      return [
        base[0],
        base[1],
        {
          id: "3",
          hl: "1.cool",
          err: true,
          n: "ar",
          fn: "autoCheck",
          by: "Arduino · autoCheck()",
          t: "Bỏ qua vì chưa hết 5 phút nghỉ (MIN_GAP_MS)",
          d: "Nước cần thời gian thấm xuống đất. Dù độ ẩm vẫn dưới ngưỡng, hệ thống chặn tưới liên tiếp trong vòng 300.000ms sau lần tưới gần nhất.",
          in: mem("hasWatered = true, elapsed < 300s"),
          out: mem("return (chờ hết cooldown)"),
          v: { hasWatered: "true", MIN_GAP_MS: 300000 },
          set: { pumpVar: "OFF (Chờ 5 phút)" },
          l: "Cơ chế chống úng rễ: tránh việc bơm chạy lặp lại liên tục trước khi cảm biến kịp nhận biết nước thấm."
        }
      ];
    }

    return base;
  }
});

/* ===== NV2 ===== */
addNV({
  id: 2,
  title: "Truyền Telemetry & Lọc Deadband lên Web",
  actor: "Hệ thống (1s / 1.5s)",
  cond: "ESP8266 kết nối WiFi & HiveMQ",
  reqs: ["R3", "R4"],
  intro: "Theo dõi chuỗi UART từ Arduino qua ESP8266 (hiển thị LCD 16x2 và lọc deadband ±2%), lên HiveMQ Broker, qua Node.js Server và đẩy tới Web UI qua WebSocket.",
  inputs: [
    { id: "soil", label: "Độ ẩm mới (%)", min: 0, max: 100, step: 1, value: 37 },
    { id: "prevSoil", label: "Độ ẩm đã gửi trước đó (%)", min: 0, max: 100, step: 1, value: 40 }
  ],
  scenarios: [
    ["ok", "Thay đổi >= 2% (Đẩy lên Web)"],
    ["deadband", "Biến thiên < 2% (Lọc nhiễu)"],
    ["uno_off", "Mất kết nối UART Uno (> 10s)"]
  ],
  init({ input, sc }) {
    return {
      hw: `Cảm biến: ${input.soil}%`,
      ar: `soilPct=${input.soil}%`,
      esp: sc === "uno_off" ? "lastTelemetry > 10s" : `lastPubSoil=${input.prevSoil}%`,
      br: "topic: status",
      be: `currentState.soil=${input.prevSoil}%`,
      ui: `Hiển thị: ${input.prevSoil}%`,
      cut: sc === "uno_off" ? ["uart"] : [],
      vAr: `${input.soil}%`,
      vEsp: `${input.prevSoil}%`,
      vBe: `${input.prevSoil}%`,
      vUi: `${input.prevSoil}%`
    };
  },
  truth: [
    "Giá trị độ ẩm đang nằm ở từng tầng",
    [
      ["Arduino (H)", (s) => s.vAr],
      ["ESP8266 (lastPub)", (s) => s.vEsp],
      ["Server (currentState)", (s) => s.vBe],
      ["Web UI (#soilVal)", (s) => s.vUi]
    ]
  ],
  steps({ input, sc }) {
    const soil = Number(input.soil);
    const prev = Number(input.prevSoil);
    const diff = Math.abs(soil - prev);
    const line = `M:1,P:0,H:${soil},T:1797401800,I:60,S:40,D:10,R:0`;
    const json = `{"online":1,"auto":1,"pump":0,"soil":${soil},"thr":40,"interval":60,"dur":10,"remain":0}`;

    if (sc === "uno_off") {
      return num([
        {
          n: "ar",
          fn: "sendTelemetry",
          err: true,
          by: "Đường dây UART D10-D11 ↔ D5-D6",
          t: "Không nhận được khung UART từ Uno",
          d: "Dây UART bị tuột hoặc Arduino mất nguồn. ESP8266 không nhận được dòng M:... mới trong hơn 10.000ms.",
          in: uart("Im lặng > 10 giây"),
          out: mem("unoOnline() == false"),
          v: { "millis() - lastTelemetryMs": "> 10000" }
        },
        {
          n: "esp",
          hl: "2.unooff",
          err: true,
          fn: "espLcd",
          by: "ESP8266 · updateLcd()",
          t: "LCD báo mất kết nối Uno",
          d: "Màn hình LCD 16x2 chuyển sang thông báo lỗi và ESP8266 gửi JSON với online: 0 lên MQTT.",
          in: mem("unoOnline() == false"),
          out: scr("Mat ket noi Uno\nKiem tra day Uno"),
          v: { curOnline: 0 },
          set: { esp: "LCD: Mat ket noi Uno", vEsp: "online=0" }
        },
        {
          n: "ui",
          fn: "webWs",
          err: true,
          by: "Web UI · ws.onmessage",
          t: "Web đổi badge sang Mất kết nối Uno",
          d: "Sau khi nhận state mới từ Server qua WebSocket, giao diện đổi badge #connBadge sang màu đỏ.",
          in: ws('{"online":0,...}'),
          out: scr("Badge: Mất kết nối Uno"),
          move: ["ws", -1, "online:0"],
          v: { "d.online": 0 },
          set: { be: "online: 0", ui: "Badge đỏ: Mất kết nối Uno", vBe: "online=0", vUi: "Offline" }
        }
      ]);
    }

    const s = num([
      {
        n: "ar",
        fn: "sendTelemetry",
        by: "Arduino · sendTelemetry()",
        t: "Đóng gói và gửi chuỗi UART mỗi 1 giây",
        d: "Arduino ghép 8 thông số thành 1 dòng ASCII ngăn cách bởi dấu phẩy và gửi qua SoftwareSerial 9600 baud.",
        in: mem(`soilPct = ${soil}`),
        out: uart(line),
        move: ["uart", 1, `H:${soil}`],
        v: { autoMode: 1, pumpOn: 0, soilPct: soil, remain: 0 }
      },
      {
        n: "esp",
        fn: "espUart",
        by: "ESP8266 · parseTelemetry()",
        t: "ESP8266 phân tích chuỗi UART",
        d: "sscanf() tách đủ 8 trường thì mới cập nhật biến nội bộ và làm mới mốc lastTelemetryMs.",
        in: uart(line),
        out: mem(`soil = ${soil}, hasNewData = true`),
        v: { soil, thr: 40, interval: 60 }
      },
      {
        n: "esp",
        fn: "espLcd",
        by: "ESP8266 · updateLcd()",
        t: "Cập nhật màn hình LCD I2C 16x2",
        d: "Mỗi 500ms, ESP8266 định dạng lại 2 dòng hiển thị giờ RTC, chế độ AUTO/MANUAL, độ ẩm và trạng thái bơm.",
        in: mem(`soil=${soil}%, pump=0`),
        out: scr(`13:20:00  AUTO\nAm: ${String(soil).padStart(2, " ")}%  Bom:OFF`),
        v: { addr: "0x27", soil }
      },
      {
        n: "esp",
        fn: "espPublish",
        by: "ESP8266 · hasStateChangedForMqtt()",
        t: "Kiểm tra ngưỡng biến thiên SOIL_DEADBAND = 2",
        d: `Độ lệch |${soil} - ${prev}| = ${diff}% (>= 2%). Thay đổi đủ lớn nên ESP8266 cho phép publish ngay.`,
        in: mem(`soil=${soil}, lastPubSoil=${prev}`),
        out: mem("changed = true"),
        v: { diff, SOIL_DEADBAND: 2, changed: "true" }
      },
      {
        n: "esp",
        fn: "espPublish",
        by: "ESP8266 · publishStatusMqtt()",
        t: "Publish JSON (retained) lên HiveMQ",
        d: "Cờ retained = true giúp Server hoặc thiết bị mới kết nối nhận được trạng thái gần nhất ngay lập tức.",
        in: mem(json),
        out: mq("vinh_iot_2026/tuoicay/status", json),
        move: ["mqtt", 1, `soil:${soil}`],
        v: { lastPubSoil: soil },
        set: { esp: `Đã publish soil=${soil}%`, br: `retained soil=${soil}%`, vEsp: `${soil}%` }
      },
      {
        n: "be",
        fn: "serverMqtt",
        by: "Server · mqttClient.on('message')",
        t: "Backend nhận MQTT và kiểm tra lại deadband",
        d: "server.js parse JSON, gắn updatedAt theo giờ Việt Nam và gọi hasMeaningfulChange() trước khi broadcast.",
        in: mq("status", json),
        out: mem(`currentState.soil = ${soil}`),
        move: ["mqtt", -1, `soil:${soil}`],
        v: { "candidate.soil": soil },
        set: { be: `currentState.soil=${soil}%`, vBe: `${soil}%` }
      },
      {
        n: "be",
        fn: "serverMqtt",
        by: "Server · broadcastState()",
        t: "Đẩy bản tin qua WebSocket tới các trình duyệt",
        d: "Mọi tab Web đang mở kết nối WebSocket ở trạng thái OPEN đều nhận được gói { type: 'state', data }.",
        in: mem("lastBroadcastState = currentState"),
        out: ws(`{"type":"state","data":{"soil":${soil},...}}`),
        move: ["ws", -1, `state soil=${soil}`],
        v: { "wss.clients.size": 1 }
      },
      {
        n: "ui",
        fn: "webWs",
        by: "Web UI · ws.onmessage",
        t: "Cập nhật giao diện theo thời gian thực",
        d: "Trang web cập nhật #soilVal, #thrVal, #modeVal, #pumpVal và badge Uno Online mà không cần tải lại trang.",
        in: ws(`soil=${soil}`),
        out: scr(`Độ ẩm: ${soil}% · Uno Online`),
        v: { "d.soil": soil, "d.online": 1 },
        set: { ui: `Hiển thị: ${soil}% (Online)`, vUi: `${soil}%` }
      }
    ]);

    if (sc === "deadband") {
      return [
        s[0],
        s[1],
        s[2],
        {
          id: "4",
          hl: "2.db",
          n: "esp",
          fn: "espPublish",
          by: "ESP8266 · publishStatusMqtt()",
          t: "Bỏ qua publish vì biến thiên < 2%",
          d: `Độ lệch |${soil} - ${prev}| = ${diff}% < SOIL_DEADBAND (2). ESP8266 không gửi để tránh spam broker; bản tin chỉ gửi lại khi lệch >= 2% hoặc tới chu kỳ heartbeat 30 giây.`,
          in: mem(`diff = ${diff} < 2`),
          out: mem("return (không gửi MQTT)"),
          v: { diff, SOIL_DEADBAND: 2, HEARTBEAT_INTERVAL_MS: 30000 },
          set: { esp: `Giữ nguyên lastPubSoil=${prev}%` },
          l: "Deadband giúp lọc nhiễu nhảy số ±1% của cảm biến analog và tiết kiệm băng thông MQTT."
        }
      ];
    }

    return s;
  }
});

/* ===== NV3 ===== */
addNV({
  id: 3,
  title: "Điều khiển Chế độ & Bơm Thủ công từ Web",
  actor: "Người dùng trên Web UI",
  cond: "WebSocket & MQTT đang kết nối",
  reqs: ["R5"],
  intro: "Luồng lệnh ngược chiều từ trình duyệt → Node.js Server → HiveMQ Broker → ESP8266 (gửi UART 2 lần chống nhiễu) → Arduino Uno xử lý an toàn.",
  inputs: [
    {
      id: "action",
      label: "Lệnh điều khiển",
      options: [
        ["WATER:1", "WATER:1 (Bật bơm thủ công)"],
        ["STOP:1", "STOP:1 (Tắt bơm ngay)"],
        ["MODE:1", "MODE:1 (Chuyển sang AUTO)"],
        ["MODE:0", "MODE:0 (Chuyển sang MANUAL)"]
      ],
      value: "WATER:1"
    }
  ],
  scenarios: [
    ["ok", "Thực thi thành công (MANUAL)"],
    ["in_auto", "Gửi WATER:1 khi đang ở AUTO"],
    ["mode_switch", "Đang bơm mà đổi sang AUTO"],
    ["broker_down", "Mất kết nối Broker"]
  ],
  init({ sc }) {
    const isAuto = sc === "in_auto";
    return {
      hw: sc === "mode_switch" ? "Bơm ĐANG BẬT" : "Bơm TẮT",
      ar: isAuto ? "AUTO | Bơm OFF" : sc === "mode_switch" ? "MANUAL | Bơm ON" : "MANUAL | Bơm OFF",
      esp: "Subscribe cmd",
      br: sc === "broker_down" ? "Mất kết nối" : "Sẵn sàng",
      be: "WS Open",
      ui: "Chờ bấm nút",
      cut: sc === "broker_down" ? ["mqtt"] : []
    };
  },
  truth: [
    "Đường đi của lệnh điều khiển",
    [
      ["Web gửi", (s) => s.ui],
      ["MQTT Broker", (s) => s.br],
      ["Trạng thái Arduino", (s) => s.ar]
    ]
  ],
  steps({ input, sc }) {
    const cmd = sc === "mode_switch" ? "MODE:1" : sc === "in_auto" ? "WATER:1" : input.action;

    const s = num([
      {
        n: "ui",
        fn: "webCmd",
        by: "Người dùng bấm nút trên Web",
        t: "Web UI gửi JSON qua WebSocket",
        d: `Hàm sendCmd('${cmd}') kiểm tra socket đang OPEN và gửi gói { type: 'cmd', command: '${cmd}' } lên Server.`,
        in: scr(`Bấm nút gửi ${cmd}`),
        out: ws(`{"type":"cmd","command":"${cmd}"}`),
        move: ["ws", 1, cmd],
        v: { command: `"${cmd}"` },
        set: { ui: `Đã gửi ${cmd}` }
      },
      {
        n: "be",
        fn: "serverCmd",
        by: "Server · ws.on('message')",
        t: "Backend chuyển tiếp lệnh lên MQTT",
        d: "Node.js Server nhận tin nhắn WebSocket type === 'cmd' và publish nguyên chuỗi lệnh vào topic vinh_iot_2026/tuoicay/cmd.",
        in: ws(`command = "${cmd}"`),
        out: mq("vinh_iot_2026/tuoicay/cmd", cmd),
        move: ["mqtt", 1, cmd],
        v: { TOPIC_CMD: '"vinh_iot_2026/tuoicay/cmd"' },
        set: { br: `Nhận lệnh ${cmd}` }
      },
      {
        n: "esp",
        fn: "espCmd",
        by: "ESP8266 · mqttCallback()",
        t: "ESP8266 nhận MQTT và gửi UART 2 lần",
        d: "sendUnoCommand() gửi chuỗi lệnh xuống Arduino 2 lần cách nhau 60ms để phòng trường hợp SoftwareSerial bỏ sót ký tự đầu.",
        in: mq("cmd", cmd),
        out: uart(`${cmd}\\n (x2 lần)`),
        move: ["uart", -1, cmd],
        v: { msg: `"${cmd}"` },
        set: { esp: `Chuyển UART: ${cmd}` }
      },
      {
        n: "ar",
        fn: "unoCmd",
        by: "Arduino · processCommand()",
        t: "Arduino phân tích tiền tố lệnh",
        d: "So khớp tiền tố MODE:, WATER:, STOP: để gọi hàm tương ứng.",
        in: uart(cmd),
        out: mem(`Gọi hàm xử lý ${cmd}`),
        v: { cmd: `"${cmd}"` }
      },
      {
        n: "hw",
        fn: "pumpStart",
        by: "Arduino · startWatering() / pumpStart()",
        t: "Cập nhật Relay & gửi Telemetry phản hồi",
        d: "Arduino thực thi lệnh, đặt lastSend = 0 để gửi ngay trạng thái mới lên ESP8266 → Server → Web.",
        in: mem(cmd),
        out: gpio("D8", cmd === "STOP:1" || cmd === "MODE:1" ? "Bơm OFF" : "Bơm ON"),
        move: ["gpio", -1, cmd],
        v: { pumpOn: cmd === "WATER:1" ? "true" : "false" },
        set: {
          hw: cmd === "WATER:1" ? "Bơm ĐANG BẬT" : "Bơm ĐÃ TẮT",
          ar: `${cmd === "MODE:1" ? "AUTO" : "MANUAL"} | ${cmd === "WATER:1" ? "Bơm ON" : "Bơm OFF"}`
        }
      }
    ]);

    if (sc === "broker_down") {
      return [
        s[0],
        {
          ...s[1],
          hl: "3.brok",
          err: true,
          t: "Lệnh không tới được ESP8266",
          d: "Kết nối tới broker.hivemq.com bị ngắt nên lệnh không thể truyền xuống mạch.",
          out: mem("MQTT Disconnected"),
          set: { br: "Mất kết nối!" }
        }
      ];
    }

    if (sc === "in_auto") {
      return [
        s[0],
        s[1],
        s[2],
        s[3],
        {
          id: "5",
          hl: "3.auto",
          err: true,
          n: "ar",
          fn: "unoModeWater",
          by: "Arduino · startWatering()",
          t: "Từ chối bật bơm vì đang ở chế độ AUTO",
          d: "Điều kiện (!autoMode && !pumpOn) không thỏa. Trong chế độ AUTO, chỉ cảm biến mới được quyền bật bơm.",
          in: mem("autoMode = true"),
          out: mem("Bỏ qua WATER:1"),
          v: { autoMode: "true", pumpOn: "false" },
          set: { ar: "AUTO | Từ chối WATER:1" },
          l: "Muốn tưới thủ công từ Web, cần gửi MODE:0 trước rồi mới gửi WATER:1."
        }
      ];
    }

    if (sc === "mode_switch") {
      return [
        s[0],
        s[1],
        s[2],
        s[3],
        {
          id: "5",
          hl: "3.msw",
          n: "ar",
          fn: "unoModeWater",
          by: "Arduino · setMode(true)",
          t: "Tắt bơm ngay và kích hoạt đo lại",
          d: "Khi chuyển từ MANUAL sang AUTO trong lúc bơm đang chạy, setMode() gọi pumpStop() ngay để tránh bơm chạy quá lố và đặt measureNow = true.",
          in: mem("pumpOn = true → MODE:1"),
          out: gpio("D8", "RELAY_OFF (HIGH)"),
          move: ["gpio", -1, "D8=HIGH (OFF)"],
          v: { autoMode: "true", pumpOn: "false", measureNow: "true" },
          set: { hw: "Bơm ĐÃ TẮT", ar: "AUTO | Bơm OFF (đo ngay)" }
        }
      ];
    }

    return s;
  }
});

/* ===== NV4 ===== */
addNV({
  id: 4,
  title: "Cập nhật Cấu hình Ngưỡng & Lưu EEPROM (SET:I,S,D)",
  actor: "Quản trị / Hệ thống",
  cond: "Arduino đang chạy",
  reqs: ["R6"],
  intro: "Lệnh SET:<interval>,<thr>,<dur> cho phép đổi chu kỳ đo, ngưỡng ẩm và thời gian bơm từ xa, ràng buộc miền hợp lệ và chỉ ghi EEPROM khi giá trị thực sự thay đổi.",
  inputs: [
    { id: "interval", label: "Chu kỳ đo (s)", min: 1, max: 90000, step: 1, value: 120 },
    { id: "thr", label: "Ngưỡng (%)", min: 1, max: 150, step: 1, value: 45 },
    { id: "dur", label: "Thời lượng (s)", min: 1, max: 900, step: 1, value: 15 }
  ],
  scenarios: [
    ["ok", "Thay đổi hợp lệ → Ghi EEPROM"],
    ["same", "Giống giá trị cũ (Không ghi EEPROM)"],
    ["oor", "Vượt giới hạn → Tự ép về biên"]
  ],
  init() {
    return {
      hw: "EEPROM: I=60, S=40, D=10",
      ar: "cfg: I=60, S=40, D=10",
      esp: "Chờ telemetry",
      br: "topic: cmd",
      be: "Sẵn sàng",
      ui: "Gửi lệnh SET"
    };
  },
  truth: [
    "Thông số cấu hình trên Arduino",
    [
      ["intervalSec", (s) => s.ar.match(/I=\d+/)?.[0] || "--"],
      ["threshold", (s) => s.ar.match(/S=\d+/)?.[0] || "--"],
      ["EEPROM", (s) => s.hw]
    ]
  ],
  steps({ input, sc }) {
    let iVal = Number(input.interval);
    let tVal = Number(input.thr);
    let dVal = Number(input.dur);
    if (sc === "same") {
      iVal = 60; tVal = 40; dVal = 10;
    } else if (sc === "oor") {
      iVal = 5; tVal = 120; dVal = 999;
    }

    const ci = Math.min(86400, Math.max(10, iVal));
    const ct = Math.min(95, Math.max(5, tVal));
    const cd = Math.min(600, Math.max(1, dVal));
    const cmd = `SET:${iVal},${tVal},${dVal}`;

    const s = num([
      {
        n: "esp",
        fn: "espCmd",
        by: "ESP8266 · sendUnoCommand()",
        t: "Gửi lệnh SET qua UART xuống Arduino",
        d: `Chuỗi "${cmd}" được truyền xuống Arduino qua SoftwareSerial.`,
        in: mq("cmd", cmd),
        out: uart(cmd),
        move: ["uart", -1, cmd],
        v: { cmd: `"${cmd}"` }
      },
      {
        n: "ar",
        fn: "unoCmd",
        by: "Arduino · processCommand()",
        t: "Tách 3 số và ép vào miền an toàn bằng constrain()",
        d: "strtol() đọc lần lượt interval [10..86400], threshold [5..95], duration [1..600].",
        hl: sc === "oor" ? "4.oor" : "4.2",
        in: uart(cmd),
        out: mem(`newI=${ci}, newThr=${ct}, newDur=${cd}`),
        v: { newInterval: ci, newThr: ct, newDur: cd }
      },
      {
        n: "ar",
        fn: "unoCmd",
        by: "Arduino · processCommand()",
        t: "So sánh với cấu hình hiện tại trong RAM",
        d: "Kiểm tra xem có bất kỳ thông số nào khác với cfg hiện tại hay không.",
        in: mem(`Cũ: (60, 40, 10)\nMới: (${ci}, ${ct}, ${cd})`),
        out: mem(sc === "same" ? "Giống hệt → Bỏ qua EEPROM.put()" : "Có thay đổi → Ghi EEPROM"),
        hl: sc === "same" ? "4.same" : "4.3",
        v: { changed: sc === "same" ? "false" : "true" }
      }
    ]);

    if (sc === "same") {
      s[2].l = "EEPROM của ATmega328P chỉ chịu khoảng 100.000 chu kỳ ghi. Kiểm tra trước khi ghi giúp bảo vệ tuổi thọ bộ nhớ.";
      return s;
    }

    s.push({
      id: "4",
      hl: "4.4",
      n: "hw",
      fn: "unoCmd",
      by: "Arduino · saveSettings()",
      t: "Ghi cấu hình mới vào EEPROM",
      d: "EEPROM.put(0, cfg) lưu cấu trúc Settings (kèm MAGIC 0xA55A) để giữ nguyên thông số kể cả khi mất điện.",
      in: mem(`cfg = { ${ci}, ${ct}, ${cd} }`),
      out: mem("EEPROM địa chỉ 0 đã cập nhật"),
      v: { MAGIC: "0xA55A" },
      set: {
        hw: `EEPROM: I=${ci}, S=${ct}, D=${cd}`,
        ar: `cfg: I=${ci}, S=${ct}, D=${cd}`
      }
    });

    s.push({
      id: "5",
      hl: "4.5",
      n: "ar",
      fn: "sendTelemetry",
      by: "Arduino · sendTelemetry()",
      t: "Phát telemetry ngay để xác nhận lên Web",
      d: "Cuối processCommand(), Arduino gọi sendTelemetry() ngay để ESP8266 và Web thấy ngưỡng S mới.",
      in: mem(`I:${ci}, S:${ct}, D:${cd}`),
      out: uart(`M:1,P:0,H:35,...,I:${ci},S:${ct},D:${cd},R:0`),
      move: ["uart", 1, `S:${ct},D:${cd}`],
      v: { "cfg.threshold": ct, "cfg.durationSec": cd },
      set: { esp: `Nhận thr=${ct}%` }
    });

    return s;
  }
});

/* ===== NV5 ===== */
addNV({
  id: 5,
  title: "Nút nhấn cứng tại chỗ & Đồng bộ RTC DS1302",
  actor: "Người dùng tại mạch / Lệnh TIME",
  cond: "Nút D2/D3 hoặc module DS1302",
  reqs: ["R7"],
  intro: "Xử lý nút nhấn vật lý (chống dội phím 25ms) để chuyển chế độ hoặc tưới tay không cần WiFi, và đồng bộ đồng hồ thời gian thực DS1302 qua lệnh TIME:<epoch>.",
  inputs: [
    {
      id: "op",
      label: "Thao tác",
      options: [
        ["btn_water", "Nhấn nút cứng Tưới (D3)"],
        ["btn_mode", "Nhấn nút cứng Mode (D2)"],
        ["sync_time", "Gửi lệnh TIME:1797401800"]
      ],
      value: "btn_water"
    }
  ],
  scenarios: [
    ["ok", "Thực thi chuẩn xác"],
    ["bounce", "Nhiễu tiếp điểm nút nhấn (< 25ms)"],
    ["bad_time", "Epoch TIME sai (< năm 2000)"]
  ],
  init() {
    return {
      hw: "D2=HIGH, D3=HIGH | DS1302",
      ar: "MANUAL | Bơm OFF",
      esp: "Hiển thị giờ trên LCD",
      br: "Không tham gia (nút cứng)",
      be: "Đợi telemetry",
      ui: "Cập nhật khi có telemetry"
    };
  },
  truth: [
    "Trạng thái xử lý phần cứng",
    [
      ["Chân phần cứng", (s) => s.hw],
      ["Arduino Uno", (s) => s.ar],
      ["ESP8266 LCD", (s) => s.esp]
    ]
  ],
  steps({ input, sc }) {
    if (sc === "bad_time" || input.op === "sync_time") {
      const ep = sc === "bad_time" ? 500000 : 1797401800;
      const valid = ep > 946684800;
      return num([
        {
          n: "ar",
          hl: "5.t1",
          fn: "unoCmd",
          by: "Arduino · processCommand()",
          t: `Nhận lệnh TIME:${ep}`,
          d: "Arduino dùng strtoul() chuyển chuỗi sang số nguyên 32-bit unsigned (Unix epoch).",
          in: uart(`TIME:${ep}`),
          out: mem(`ep = ${ep}`),
          v: { ep, MIN_EPOCH_2000: 946684800 }
        },
        {
          n: "hw",
          hl: valid ? "5.t2" : "5.tinv",
          err: !valid,
          fn: "unoCmd",
          by: "Arduino · rtc.SetDateTime()",
          t: valid ? "Ghi thời gian mới vào DS1302" : "Từ chối vì epoch trước năm 2000",
          d: valid
            ? "Trừ đi 946684800 giây (mốc 01/01/2000 của thư viện RtcDS1302) rồi ghi vào chip RTC qua 3 dây D4-D6."
            : "ep <= 946684800UL là thời gian không hợp lệ (hoặc lỗi parse). Arduino giữ nguyên giờ cũ trên DS1302.",
          in: mem(`ep = ${ep}`),
          out: gpio("D4-D6", valid ? "DS1302 cập nhật giờ mới" : "Không ghi DS1302"),
          v: { "ep > 946684800UL": String(valid) },
          set: {
            hw: valid ? "DS1302: Đã đồng bộ" : "DS1302: Giữ nguyên",
            esp: valid ? "LCD cập nhật HH:MM:SS mới" : "LCD giữ giờ cũ"
          }
        }
      ]);
    }

    const pin = input.op === "btn_mode" ? "D2" : "D3";
    const s = num([
      {
        n: "hw",
        hl: "5.b1",
        fn: "unoBtn",
        by: `Người dùng nhấn nút ${pin}`,
        t: "Phát hiện sườn xuống ở chân INPUT_PULLUP",
        d: `Nút nhấn kéo chân ${pin} từ HIGH xuống LOW. Mốc thời gian btn[i].t = millis() được ghi nhận để bắt đầu đếm lọc nhiễu.`,
        in: gpio(pin, "HIGH → LOW"),
        out: mem("btn[i].last = LOW, btn[i].t = millis()"),
        move: ["gpio", 1, `${pin}=LOW`],
        v: { pin, r: "LOW" }
      },
      {
        n: "ar",
        hl: "5.b2",
        fn: "unoBtn",
        by: "Arduino · handleButtons()",
        t: "Xác nhận giữ ổn định >= 25ms (Debounce)",
        d: "Sau 25ms tín hiệu vẫn ở mức LOW, Arduino xác nhận đây là thao tác nhấn thật và gọi onButton().",
        in: mem("millis() - btn[i].t >= 25"),
        out: mem("Gọi onButton()"),
        v: { stable: "LOW", elapsed: "26 ms" }
      },
      {
        n: "ar",
        hl: "5.b3",
        fn: "unoBtn",
        by: "Arduino · onButton()",
        t: input.op === "btn_mode" ? "Đảo chế độ AUTO ↔ MANUAL" : "Bật / Tắt bơm thủ công",
        d: input.op === "btn_mode"
          ? "setMode(!autoMode) chuyển chế độ ngay tại tủ điện mà không cần mạng."
          : "Nếu bơm đang chạy thì pumpStop(), nếu đang tắt (và ở MANUAL) thì startWatering().",
        in: mem(input.op === "btn_mode" ? "i == 0" : "i == 1"),
        out: gpio("D8", input.op === "btn_mode" ? "Đổi chế độ AUTO" : "RELAY_ON (Bơm ON)"),
        v: { action: input.op },
        set: {
          hw: input.op === "btn_mode" ? "Nút D2 vừa nhấn" : "Bơm ĐANG BẬT",
          ar: input.op === "btn_mode" ? "AUTO | Bơm OFF" : "MANUAL | Bơm ON",
          esp: "LCD cập nhật sau 1s"
        }
      }
    ]);

    if (sc === "bounce") {
      return [
        s[0],
        {
          id: "2",
          hl: "5.bnc",
          err: true,
          n: "ar",
          fn: "unoBtn",
          by: "Arduino · handleButtons()",
          t: "Loại bỏ nhiễu tiếp điểm (< 25ms)",
          d: "Tiếp điểm cơ khí bị rung làm mức điện áp nhảy lại HIGH trước khi đủ 25ms. Bộ đếm btn[i].t bị reset, onButton() không bị gọi nhầm.",
          in: mem("millis() - btn[i].t = 8 ms < 25 ms"),
          out: mem("Reset bộ đếm debounce"),
          v: { elapsed: "8 ms", threshold: "25 ms" },
          l: "Nhờ lọc debounce bằng millis(), 1 lần bấm không bao giờ bị hiểu nhầm thành 2 lần bấm liên tiếp."
        }
      ];
    }

    return s;
  }
});
