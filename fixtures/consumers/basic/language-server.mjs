import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const server = spawn(process.execPath, [process.argv[2], "--stdio"], {
  stdio: ["pipe", "pipe", "pipe"],
});
let buffer = Buffer.alloc(0);
let stderr = "";
let initialized = false;
let shutdown = false;
const timer = setTimeout(() => {
  server.kill();
  console.error("Language server handshake timed out.");
  process.exitCode = 1;
}, 15_000);

function send(message) {
  const body = JSON.stringify(message);
  server.stdin.write(`Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`);
}

server.stderr.setEncoding("utf8");
server.stderr.on("data", (chunk) => {
  stderr += chunk;
});
server.stdout.on("data", (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (true) {
    const headerEnd = buffer.indexOf("\r\n\r\n");
    if (headerEnd < 0) break;
    const header = buffer.subarray(0, headerEnd).toString("ascii");
    const length = Number(/^Content-Length:\s*(\d+)/imu.exec(header)?.[1]);
    assert.ok(Number.isSafeInteger(length) && length > 0, "Invalid LSP frame");
    const end = headerEnd + 4 + length;
    if (buffer.length < end) break;
    const message = JSON.parse(buffer.subarray(headerEnd + 4, end).toString("utf8"));
    buffer = buffer.subarray(end);
    if (message.id === 1) {
      assert.ok(message.result?.capabilities, "Initialize response lacks capabilities");
      initialized = true;
      send({ jsonrpc: "2.0", method: "initialized", params: {} });
      send({ jsonrpc: "2.0", id: 2, method: "shutdown", params: null });
    } else if (message.id === 2) {
      assert.equal(message.result, null);
      shutdown = true;
      send({ jsonrpc: "2.0", method: "exit" });
      server.stdin.end();
    }
  }
});
server.on("error", (error) => {
  clearTimeout(timer);
  console.error(error);
  process.exitCode = 1;
});
server.on("exit", (code) => {
  clearTimeout(timer);
  if (code !== 0 || !initialized || !shutdown) {
    console.error(`Language server handshake failed: exit ${code}; ${stderr}`);
    process.exitCode = 1;
  }
});
send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { processId: null, capabilities: {} },
});
