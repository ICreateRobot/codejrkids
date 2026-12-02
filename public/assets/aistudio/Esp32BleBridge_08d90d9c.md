# Esp32BleBridge SDK 使用文档

`Esp32BleBridge.ts` 是一个**单文件、零第三方依赖**的浏览器 Web Serial + ESP32-C3 BLE 中继通信 SDK。你可以直接将该文件复制到任意 Web 项目（React、Vue 3、Svelte、Next.js 或原生 TypeScript/Vite）中引入调用，无需引入额外库，也不依赖当前调试网页的界面代码。

---

## 目录

1. [运行环境与引入方式](#1-运行环境与引入方式)
2. [初始化配置与检测浏览器支持](#2-初始化配置与检测浏览器支持)
3. [串口连接、波特率与断开](#3-串口连接波特率与断开)
4. [设备在线检测与状态同步](#4-设备在线检测与状态同步)
5. [扫描附近蓝牙设备](#5-扫描附近蓝牙设备)
6. [连接与断开 BK3432 蓝牙设备](#6-连接与断开-bk3432-蓝牙设备)
7. [手动指定 GATT 收发通道与写入模式](#7-手动指定-gatt-收发通道与写入模式)
8. [向蓝牙发送数据（HEX / 字节数组 / 文本）](#8-向蓝牙发送数据hex--字节数组--文本)
9. [接收蓝牙返回数据](#9-接收蓝牙返回数据)
10. [RAW 纯二进制透传模式](#10-raw-纯二进制透传模式)
11. [断线自动重连与串口断开联动](#11-断线自动重连与串口断开联动)
12. [NVS 开机自动连接指定蓝牙](#12-nvs-开机自动连接指定蓝牙)
13. [发送自定义底层串口指令](#13-发送自定义底层串口指令)
14. [日志获取、导出与错误监听](#14-日志获取导出与错误监听)
15. [内置编解码与格式化工具函数](#15-内置编解码与格式化工具函数)
16. [在 React / Vue 3 中的完整集成示例](#16-在-react--vue-3-中的完整集成示例)

---

## 1. 运行环境与引入方式

- **浏览器要求**：桌面版 Chrome 89+ 或 Edge 89+（依赖浏览器 Web Serial API）。
- **页面上下文**：必须运行在 `https://` 或 `http://localhost` 下，且不要放在未开放 `serial` 权限的 `iframe` 内。
- **文件引入**：将 `src/sdk/Esp32BleBridge.ts` 复制到你的项目源码目录后直接导入：

```ts
import { Esp32BleBridge } from './Esp32BleBridge';
```

---

## 2. 初始化配置与检测浏览器支持

### 检测是否支持 Web Serial

```ts
import { isWebSerialSupported, getWebSerialApi } from './Esp32BleBridge';

if (!isWebSerialSupported()) {
  console.warn('当前浏览器不支持 Web Serial API，请改用桌面版 Chrome 或 Edge');
}

// 如需直接判断底层 navigator.serial 对象
const serialApi = getWebSerialApi();
```

### 创建客户端实例（含可选配置项）

```ts
import { Esp32BleBridge } from './Esp32BleBridge';

const bridge = new Esp32BleBridge({
  defaultBaudRate: 115200,         // 默认串口波特率，可选 115200 / 460800 / 921600
  maxLogs: 300,                    // 内存中最多保留的日志条数
  preventReloadWhenConnected: true,// 串口已连接时拦截意外刷新/关闭标签页
  autoStatusOnConnect: true,       // 打开串口 180ms 后自动发 STATUS 同步状态
  uiFlushIntervalMs: 60,           // 高频数据流下 logs 与字节计数的批量刷新间隔(ms)
});
```

---

## 3. 串口连接、波特率与断开

> 注意：浏览器安全策略要求 `connectSerial()` 必须在用户点击按钮等**交互事件回调**中触发。

### 设置波特率并打开串口

```ts
// 方式 A：先预设波特率，再连接
bridge.setBaudRate(115200);
const ok = await bridge.connectSerial();

// 方式 B：连接时直接传入波特率
const okWithBaud = await bridge.connectSerial(921600);

if (okWithBaud) {
  console.log('串口打开成功');
} else {
  console.error('串口打开失败:', bridge.serialError);
  if (bridge.isIframeBlocked) {
    console.warn('当前页面在受限 iframe 中，请引导用户在新标签页打开');
  }
}
```

### 监听串口连接状态变化

```ts
const unsubSerial = bridge.on('serialState', (state) => {
  console.log({
    supported: state.supported,
    connected: state.connected,
    connecting: state.connecting,
    baudRate: state.baudRate,
    error: state.error,
    iframeBlocked: state.iframeBlocked,
  });
});

// 不再需要时取消订阅
// unsubSerial();
```

### 主动关闭串口 & 页面销毁清理

```ts
// 主动关闭串口（可传自定义日志说明）
await bridge.disconnectSerial('用户点击断开串口');

// 组件卸载或页面销毁时彻底释放串口与所有监听器
await bridge.destroy();
```

---

## 4. 设备在线检测与状态同步

### 发送 PING 心跳

```ts
await bridge.ping();
```

### 查询并同步 ESP32-C3 与 BLE 当前状态

```ts
// 主动请求固件返回完整 status（固件版本、BLE 状态、MAC、MTU、绑定 UUID、收发字节数等）
await bridge.refreshStatus();

// 读取当前缓存的完整状态快照
console.log(bridge.status);
```

### 监听状态对象更新

```ts
bridge.on('state', (status) => {
  console.log('BLE 状态:', status.bleState); // 'IDLE' | 'SCANNING' | 'CONNECTING' | 'CONNECTED'
  console.log('已连设备:', status.connectedName, status.connectedAddr);
  console.log('协商 MTU:', status.mtu);
  console.log('TX / RX 字节:', status.txBytes, status.rxBytes);
  console.log('当前通道:', status.boundSvc, status.boundTx, status.boundRx);
});
```

---

## 5. 扫描附近蓝牙设备

### 方式 A：一行 `await` 等待扫描结果（推荐业务代码使用）

```ts
// 扫描 8 秒并在结束后直接返回按信号强度 RSSI 降序排列的设备数组
const devices = await bridge.scanAndWait(8);
devices.forEach((dev) => {
  console.log(`${dev.name || '(未命名)'} | ${dev.addr} | 类型:${dev.addrType} | RSSI:${dev.rssi}dBm`);
});
```

### 方式 B：流式实时监听扫描结果（适合列表实时刷新）

```ts
bridge.on('scanStarted', ({ duration }) => {
  console.log(`开始扫描，预计 ${duration} 秒`);
});

bridge.on('scanResult', ({ device, devices }) => {
  console.log('新发现/更新设备:', device.addr, device.name, device.rssi);
  console.log('当前列表总数:', devices.length);
});

bridge.on('scanDone', ({ count, devices }) => {
  console.log(`扫描结束，共 ${count} 台设备`, devices);
});

// 启动扫描（范围 1~30 秒）
await bridge.startScan(10);

// 如已提前找到目标设备，可随时中止扫描
await bridge.stopScan();
```

---

## 6. 连接与断开 BK3432 蓝牙设备

### 方式 A：等待蓝牙连接并完成 GATT 通道绑定（推荐业务代码使用）

```ts
try {
  // 支持传 MAC 地址或设备名；addrType 可省略（自动尝试 Public 再回退 Random），也可明确传 0 或 1
  const readyStatus = await bridge.connectBleAndWait('AA:BB:CC:DD:EE:FF', 0, 15000);
  console.log('蓝牙已就绪，可直接收发数据:', {
    addr: readyStatus.connectedAddr,
    mtu: readyStatus.mtu,
    txChar: readyStatus.boundTx,
    rxChar: readyStatus.boundRx,
  });
} catch (err) {
  console.error('蓝牙连接失败或超时:', err);
}
```

### 方式 B：非阻塞连接 + 监听各阶段生命周期事件

```ts
bridge.on('connecting', ({ addr }) => {
  console.log('正在连接:', addr);
});

bridge.on('connected', ({ addr, name, addrType, mtu }) => {
  console.log(`物理链路已建立: ${name} (${addr}), type=${addrType}, MTU=${mtu}`);
});

bridge.on('gatt', (services) => {
  console.log('完整 GATT 服务树:', services);
  // 也可随时从 bridge.gattServices 读取
});

bridge.on('ready', ({ svc, tx, rx, writeMode, subOk }) => {
  console.log(`通道就绪: svc=${svc}, tx=${tx}, rx=${rx}, mode=${writeMode}, 订阅=${subOk}`);
});

// 发起连接（支持 MAC 或广播名称）
await bridge.connectBle('BK3432-Device');
```

### 主动断开蓝牙连接

```ts
await bridge.disconnectBle();
```

---

## 7. 手动指定 GATT 收发通道与写入模式

默认情况下 ESP32-C3 会自动匹配 `NUS / FFE0 / FFF0` 或首个可用的读写/通知特征值。如果设备有多个自定义特征，可手动覆盖：

### 手动绑定 Service / TX / RX UUID

```ts
// 三个参数分别为：服务 UUID、写入(TX) UUID、通知(RX) UUID；传 '*' 表示保留当前/自动匹配
await bridge.setUuid('ffe0', 'ffe1', 'ffe1');

// 仅替换 TX 特征，Service 和 RX 保持不变
await bridge.setUuid('*', 'fff2', '*');
```

### 切换 GATT 写入方式

```ts
// 'auto'   : 自动模式（优先 Write With Response，仅支持 write_nr 时回退无响应写）
// 'resp'   : 强制 Write With Response（每包等待 BK3432 ACK 应答，适合控制指令）
// 'noresp' : 强制 Write Without Response（高速无应答写入，适合大吞吐下发）
await bridge.setWriteMode('resp');
```

---

## 8. 向蓝牙发送数据（HEX / 字节数组 / 文本）

固件会自动按协商后的 `(MTU - 3)` 字节大小进行分包发送。

### 发送十六进制（支持字符串、Uint8Array、number[] 三种格式）

```ts
// 1. 直接传十六进制字符串（空格、冒号、短横线、0x 前缀都会自动清洗）
await bridge.sendHex('AA 55 01 00 FF');
await bridge.sendHex('0x01,0x03,0x00,0x00,0x00,0x02,0xC4,0x0B');

// 2. 传字节数组 number[]
await bridge.sendHex([0xaa, 0x55, 0x01, 0x00, 0xff]);

// 3. 传 Uint8Array
const frame = new Uint8Array([0xaa, 0x55, 0x02, 0x01, 0x55]);
await bridge.sendHex(frame);

// sendBytes 是 sendHex(Uint8Array) 的语义化别名
await bridge.sendBytes(frame);
```

### 发送 UTF-8 文本（支持行尾结束符）

```ts
// 不带行尾
await bridge.sendText('AT+VER');

// 附加结束符：'' | '\r\n' | '\n' | '\r'
await bridge.sendText('AT+STATUS', '\r\n');
```

### 监听硬件写入确认事件

```ts
bridge.on('txOk', ({ len }) => {
  console.log(`ESP32-C3 已成功将 ${len} 字节写入 BK3432`);
});
```

---

## 9. 接收蓝牙返回数据

当 BK3432 通过 `Notify` 或 `Indicate` 返回数据时，ESP32-C3 会通过串口转发回来，SDK 会实时触发 `'data'` 事件（无 60ms 延迟，适合业务协议解析）：

```ts
const unsubData = bridge.on('data', (pkt) => {
  console.log('收到时间:', pkt.timestamp);
  console.log('来源特征:', pkt.charUuid);
  console.log('字节长度:', pkt.length);
  console.log('原始字节:', pkt.bytes);       // Uint8Array，可直接按协议解析帧头/校验和
  console.log('HEX(空格):', pkt.hex);        // 例如 "AA 55 01 00"
  console.log('HEX(紧凑):', pkt.hexCompact); // 例如 "AA550100"
  console.log('ASCII文本:', pkt.text);       // 可打印 UTF-8 文本
  console.log('是否RAW模式:', pkt.rawMode);

  // 示例：按自定义协议解析帧头 AA 55
  if (pkt.bytes.length >= 4 && pkt.bytes[0] === 0xaa && pkt.bytes[1] === 0x55) {
    const cmd = pkt.bytes[2];
    const val = pkt.bytes[3];
    console.log(`解析业务帧 -> cmd=0x${cmd.toString(16)}, val=${val}`);
  }
});
```

---

## 10. RAW 纯二进制透传模式

如果目标软件或业务需要**不带 JSON 包装的裸字节流**（直接串口写什么就发给蓝牙什么，蓝牙返回什么串口就直接吐什么），可开启 RAW 透传模式：

```ts
// 1. 进入 RAW 透传模式（需先连上蓝牙并绑定 TX）
await bridge.setRawMode(true);

// 2. 在 RAW 模式下，sendHex / sendText 会自动直接发送裸二进制字节，不再加 SEND_HEX 前缀
await bridge.sendHex('AA 55 01 02');
await bridge.sendText('HELLO\r\n');

// 3. 退出 RAW 透传模式（SDK 会自动静默 400ms 后发送 "+++" 退出并恢复指令模式）
await bridge.setRawMode(false);
```

---

## 11. 断线自动重连与串口断开联动

### 开启/关闭 BLE 断线自动无感重连（固件默认开启）

```ts
// 串口仍在线但蓝牙受干扰或从机超时断开时，ESP32-C3 自动在 ~350ms 后重连并恢复订阅
await bridge.setAutoReconn(true);

// 关闭自动重连
await bridge.setAutoReconn(false);
```

### 开启/关闭串口断开时自动断开蓝牙（固件默认开启）

```ts
// true : 检测到浏览器关闭或拔掉串口超过 2.5 秒时自动断开 BK3432
// false: 允许网页刷新/串口重连期间继续保持 ESP32 与 BK3432 的蓝牙连接
await bridge.setAutoDisc(false);
```

### 监听断开原因与重连状态

```ts
bridge.on('disconnected', ({ reason, reconnecting }) => {
  if (reconnecting) {
    console.warn(`蓝牙意外断开 (reason=${reason})，ESP32-C3 正在自动重连...`);
  } else {
    console.log(`蓝牙已断开 (reason=${reason})`);
  }
});
```

---

## 12. NVS 开机自动连接指定蓝牙

将 BK3432 的 MAC 地址持久化写入 ESP32-C3 内部 Flash（NVS），下次 ESP32-C3 上电时无需电脑发送指令即会自动连接：

```ts
// 参数：MAC 地址、地址类型(0=Public, 1=Random)、连上后是否自动进入 RAW 透传模式
await bridge.saveTarget('aa:bb:cc:dd:ee:ff', 0, false);

// 清除已保存的开机自连配置
await bridge.clearTarget();
```

---

## 13. 发送自定义底层串口指令

```ts
// 第二个参数 silent=true 表示不记录到 CMD 日志流
await bridge.sendCommand('STATUS');
await bridge.sendCommand('SCAN 5', true);

// 如需直接拦截固件发回的原始 JSON 对象
bridge.on('rawEvent', (evt) => {
  console.log('原始固件事件:', evt);
});
```

---

## 14. 日志获取、导出与错误监听

```ts
// 监听单条新日志（实时触发）
bridge.on('log', (entry) => {
  console.log(`[${entry.timestamp}] ${entry.direction}: ${entry.summary}`);
});

// 监听批量整理后的日志数组（默认每 60ms 批量刷新，最大 maxLogs 条）
bridge.on('logs', (allLogs) => {
  console.log('当前日志总条数:', allLogs.length);
});

// 监听通信或固件报错
bridge.on('error', ({ code, message }) => {
  console.error(`桥接错误 [${code}]: ${message}`);
});

// 导出纯文本格式日志（可直接生成 Blob 下载）
const txtContent = bridge.exportLogsText();
console.log(txtContent);

// 清空日志缓存
bridge.clearLogs();
```

---

## 15. 内置编解码与格式化工具函数

不需要额外安装工具库，`Esp32BleBridge.ts` 已同时导出所有辅助函数：

```ts
import {
  parseHexInput,
  hexToBytes,
  bytesToHex,
  formatHexSpaced,
  bytesToPrintableText,
  shortUuid,
  formatTimestamp,
  formatDisconnectReason,
} from './Esp32BleBridge';

// 1. 校验并解析用户输入的 HEX 字符串
const parsed = parseHexInput('aa 55 01 ff');
if ('bytes' in parsed) {
  console.log(parsed.bytes);      // Uint8Array(4) [170, 85, 1, 255]
  console.log(parsed.normalized); // "AA 55 01 FF"
} else {
  console.warn(parsed.error);     // 输入不合法时的中文错误提示
}

// 2. 十六进制字符串 <-> Uint8Array 互转
const raw = hexToBytes('AA550100');
const hexSpaced = bytesToHex(raw, true);   // "AA 55 01 00"
const hexCompact = bytesToHex(raw, false); // "AA550100"

// 3. 格式化、文本解码与 UUID 简写
console.log(formatHexSpaced('aa5501'));                          // "AA 55 01"
console.log(bytesToPrintableText(new Uint8Array([0x4f, 0x4b]))); // "OK"
console.log(shortUuid('0000ffe1-0000-1000-8000-00805f9b34fb'));  // "0xFFE1"
console.log(formatTimestamp());                                  // "14:32:05.128"
console.log(formatDisconnectReason(520));                        // " · 原因: 连接超时 (520/0x208)"
```

---

## 16. 在 React / Vue 3 中的完整集成示例

### 示例 A：在 React 项目中一行完成串口 + 蓝牙自动化控制

```tsx
import { useEffect, useRef, useState } from 'react';
import { Esp32BleBridge, BleRxPacket } from './Esp32BleBridge';

export function MyDevicePanel() {
  const bridgeRef = useRef<Esp32BleBridge | null>(null);
  const [bleState, setBleState] = useState('IDLE');
  const [lastData, setLastData] = useState('');

  useEffect(() => {
    const bridge = new Esp32BleBridge();
    bridgeRef.current = bridge;

    const unsubState = bridge.on('state', (s) => setBleState(s.bleState));
    const unsubData = bridge.on('data', (pkt: BleRxPacket) => {
      setLastData(`${pkt.hex} (${pkt.text})`);
    });

    return () => {
      unsubState();
      unsubData();
      void bridge.destroy();
    };
  }, []);

  const handleConnectAndSend = async () => {
    const bridge = bridgeRef.current;
    if (!bridge) return;

    // 1. 打开 ESP32-C3 串口
    const serialOk = await bridge.connectSerial(115200);
    if (!serialOk) return;

    // 2. 扫描并自动连接指定名称或 MAC 的 BK3432 设备
    await bridge.connectBleAndWait('AA:BB:CC:DD:EE:FF');

    // 3. 发送业务控制指令
    await bridge.sendHex('AA 55 01 00 FF');
  };

  return (
    <div>
      <button onClick={handleConnectAndSend}>一键连接设备并下发指令</button>
      <p>当前状态: {bleState}</p>
      <p>最新返回: {lastData}</p>
    </div>
  );
}
```

### 示例 B：在 Vue 3 (`<script setup lang="ts">`) 中接入

```vue
<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { Esp32BleBridge } from './Esp32BleBridge';

const bridge = new Esp32BleBridge();
const status = ref(bridge.status);
const serialConnected = ref(bridge.serialConnected);
const rxList = ref<string[]>([]);

bridge.subscribe(() => {
  status.value = bridge.status;
  serialConnected.value = bridge.serialConnected;
});

bridge.on('data', (pkt) => {
  rxList.value.push(`[${pkt.timestamp}] ${pkt.hex}`);
});

async function startWork() {
  if (await bridge.connectSerial(115200)) {
    const devices = await bridge.scanAndWait(6);
    const target = devices.find((d) => d.name.includes('BK3432'));
    if (target) {
      await bridge.connectBleAndWait(target.addr, target.addrType);
      await bridge.sendText('AT+START', '\r\n');
    }
  }
}

onBeforeUnmount(() => {
  void bridge.destroy();
});
</script>
```
