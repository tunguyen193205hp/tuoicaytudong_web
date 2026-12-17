/* Engine dữ liệu và hàm hỗ trợ cho 4 tab: Phân tích, Mô hình hệ thống, Quy trình, Mô phỏng */
window.SIM_CODES = {};
window.SIM_NVS = [];
window.SITE_DATA = {};

function addCode(map) {
  Object.assign(window.SIM_CODES, map);
}

function addNV(nv) {
  window.SIM_NVS.push(nv);
}

function mem(text) {
  return ["mem", "Bộ nhớ / Biến", text];
}

function uart(text) {
  return ["uart", "UART 9600 baud", text];
}

function mq(topic, text) {
  return ["mqtt", `MQTT · ${topic}`, text];
}

function ws(text) {
  return ["ws", "WebSocket JSON", text];
}

function http(text) {
  return ["http", "HTTP", text];
}

function scr(text) {
  return ["mem", "Màn hình / LCD", text];
}

function gpio(pin, text) {
  return ["gpio", `GPIO · ${pin}`, text];
}

function num(arr) {
  return arr.map((item, idx) => ({ id: String(idx + 1), ...item }));
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* Tô màu cú pháp cơ bản cho C++ / JS */
function highlightSyntax(line) {
  let out = escapeHtml(line);
  // Comment //
  let comment = "";
  const cIdx = out.indexOf("//");
  if (cIdx !== -1 && !out.slice(0, cIdx).includes("http://") && !out.slice(0, cIdx).includes("ws://")) {
    comment = `<span class="c">${out.slice(cIdx)}</span>`;
    out = out.slice(0, cIdx);
  }
  // Chuỗi "..." hoặc '...'
  out = out.replace(/(&quot;|"|')([^"']*?)(\1)/g, `<span class="s">$1$2$3</span>`);
  // Từ khóa
  out = out.replace(
    /\b(void|int|bool|long|unsigned|char|const|struct|if|else|for|while|return|function|async|await|let|var|true|false|nullptr|null)\b/g,
    `<span class="k">$1</span>`
  );
  // Số
  out = out.replace(/\b(\d+(?:\.\d+)?(?:UL|L)?)\b/g, `<span class="n">$1</span>`);
  return out + comment;
}

/* Tách mã nguồn và thẻ đánh dấu §tag1,tag2 ở cuối dòng */
function parseCodeBlock(raw) {
  const trimmed = raw.replace(/^\n/, "");
  return trimmed.split("\n").map((line) => {
    const m = line.match(/^(.*?)\s*§([A-Za-z0-9_.,-]+)\s*$/);
    if (!m) return { text: line, tags: [] };
    return { text: m[1], tags: m[2].split(",").map((s) => s.trim()) };
  });
}
