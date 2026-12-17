const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const mqtt = require('mqtt');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Cấu hình HiveMQ Public Broker
const MQTT_BROKER = 'mqtt://broker.hivemq.com:1883';
const TOPIC_STATUS = 'vinh_iot_2026/tuoicay/status';
const TOPIC_CMD = 'vinh_iot_2026/tuoicay/cmd';

// Ngưỡng biến thiên tối thiểu cho độ ẩm để tránh nhiễu nhảy số liên tục
const SOIL_DEADBAND = 2;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Trạng thái hiện tại lưu trên server
let currentState = {
  online: 0,
  auto: 1,
  pump: 0,
  soil: -1,
  thr: 40,
  interval: 60,
  dur: 10,
  remain: 0,
  updatedAt: null
};

// Trạng thái chuẩn đã từng broadcast để so sánh có thay đổi thực sự hay không
let lastBroadcastState = { ...currentState };

function hasMeaningfulChange(prev, next) {
  if (prev.online !== next.online) return true;
  if (prev.auto !== next.auto) return true;
  if (prev.pump !== next.pump) return true;
  if (prev.thr !== next.thr) return true;
  if (prev.interval !== next.interval) return true;
  if (prev.dur !== next.dur) return true;
  if (prev.remain !== next.remain) return true;

  // Độ ẩm: đổi khi chuyển từ/đến trạng thái lỗi (<0) hoặc chênh >= SOIL_DEADBAND
  const prevErr = prev.soil < 0;
  const nextErr = next.soil < 0;
  if (prevErr !== nextErr) return true;
  if (!prevErr && !nextErr && Math.abs(next.soil - prev.soil) >= SOIL_DEADBAND) {
    return true;
  }

  return false;
}

function sendStateToClient(ws, stateObj) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'state', data: stateObj }));
  }
}

function broadcastState(stateObj) {
  const payload = JSON.stringify({ type: 'state', data: stateObj });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Kết nối tới HiveMQ Public Broker
const mqttClient = mqtt.connect(MQTT_BROKER, {
  clientId: 'Server_TuoiCay_' + Math.random().toString(16).slice(2, 8)
});

mqttClient.on('connect', () => {
  console.log('[MQTT] Da ket noi toi HiveMQ Public Broker!');
  mqttClient.subscribe(TOPIC_STATUS, (err) => {
    if (!err) console.log('[MQTT] Dang lang nghe topic:', TOPIC_STATUS);
  });
});

mqttClient.on('message', (topic, message) => {
  if (topic === TOPIC_STATUS) {
    try {
      const parsed = JSON.parse(message.toString());
      const candidate = {
        ...currentState,
        ...parsed,
        updatedAt: new Date().toLocaleTimeString('vi-VN')
      };

      // Cập nhật giá trị mới nhất trong bộ nhớ server
      currentState = candidate;

      // Chỉ broadcast ra WebSocket khi có thay đổi đáng kể
      if (hasMeaningfulChange(lastBroadcastState, currentState)) {
        lastBroadcastState = { ...currentState };
        console.log('[BROADCAST] Du lieu thay doi -> gui ra WebSocket:', currentState);
        broadcastState(currentState);
      }
    } catch (e) {
      console.error('[MQTT] Loi parse JSON:', e.message);
    }
  }
});

wss.on('connection', (ws) => {
  // Ngay khi client mở kết nối, gửi trạng thái hiện tại 1 lần
  sendStateToClient(ws, currentState);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      // Client chủ động hỏi xin trạng thái hiện tại
      if (msg.type === 'get_state') {
        sendStateToClient(ws, currentState);
        return;
      }

      // Client gửi lệnh điều khiển xuống MQTT
      if (msg.type === 'cmd' && typeof msg.command === 'string') {
        console.log('[WEB -> MQTT] Gui lenh:', msg.command);
        mqttClient.publish(TOPIC_CMD, msg.command);
      }
    } catch (e) {
      console.error('[WS] Loi tin nhan:', e.message);
    }
  });
});

app.get('/api/status', (req, res) => {
  res.json(currentState);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`[SERVER] Web that dang chay tai: http://localhost:${PORT}`);
});