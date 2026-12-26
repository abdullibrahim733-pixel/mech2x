// A body-side UART reference for a Linux SBC or a USB-to-3.3 V UART adapter.
// Replace readSensor with a board-specific read-only sensor adapter.
import { SerialPort } from "serialport";
import { pathToFileURL } from "node:url";
import profiles from "./profiles.json" with { type: "json" };

export function body(port, id, readSensor) {
  const p = profiles.find((p) => p.id === id);
  if (!p) throw Error("Unknown body");
  let buf = "",
    discard = false;
  const announce = () => port.write("MX1 ID " + id + "\n");
  const timer = setInterval(announce, 500);
  port.on("close", () => clearInterval(timer));
  function handle(line) {
    const [tag, op, body, sensor, extra] = line.split(" ");
    if (
      tag !== "MX1" ||
      op !== "READ" ||
      body !== id ||
      !p.steps.includes(sensor) ||
      extra !== undefined
    )
      return;
    const value = String(readSensor(sensor));
    if (/^[ -~]{1,28}$/.test(value))
      port.write("MX1 VALUE " + id + " " + sensor + " " + value + "\n");
  }
  port.on("data", (chunk) => {
    for (const ch of chunk.toString()) {
      if (ch === "\n") {
        if (!discard) handle(buf);
        buf = "";
        discard = false;
      } else if (ch !== "\r") {
        if (buf.length === 96) discard = true;
        else buf += ch;
      }
    }
  });
  return () => clearInterval(timer);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [id, path] = process.argv.slice(2);
  if (!profiles.some((p) => p.id === id) || !path)
    throw Error("Usage: node modules/body.mjs arm /dev/ttyUSB0");
  const port = new SerialPort({ path, baudRate: 115200 });
  port.on("error", (err) => {
    console.error(err.message);
    process.exit(1);
  });
  port.on("open", () =>
    console.log("Simulating " + id + " on " + path + " · synthetic samples"),
  );
  let n = 0;
  body(port, id, () => "test-" + ++n);
}
