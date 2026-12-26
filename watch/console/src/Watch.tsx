import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BatteryFull,
  Boxes,
  CircleStop,
  Grid2X2,
  Mic,
  Play,
  Rotate3D,
  Watch as Wrist,
  Wifi,
  Cpu,
  Timer,
  FileText,
  AudioLines,
  ChevronRight,
} from "lucide-react";
import {
  duration,
  type Modal,
  type Page,
  type Send,
  type State,
} from "./model";

export function Claude() {
  return (
    <svg viewBox="0 0 32 32" width="27" height="27" aria-hidden>
      <g fill="#d66c46">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            d={
              i % 2 ? "M15 16L14 1L18 2L17 16Z" : "M15 17L14.3 3L17.5 2L17 17Z"
            }
            transform={"rotate(" + (i * 360) / 13 + " 16 16)"}
          />
        ))}
      </g>
    </svg>
  );
}
export function Codex() {
  return (
    <svg
      viewBox="0 0 32 32"
      width="27"
      height="27"
      aria-hidden
      fill="none"
      stroke="currentColor"
      strokeWidth="2.35"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M9.5 25a7 7 0 0 1-2.9-13.4 10 10 0 0 1 19.3 2A6 6 0 0 1 23 25Z" />
      <path d="m11 13 3.5 3.5L11 20m6 0h4" />
    </svg>
  );
}
export const launches = [
  ["Codex", Codex],
  ["Claude Code", Claude],
  ["Voice memo", AudioLines],
  ["Timer", Timer],
] as const;

// A set of ruled surfaces drawn in light. Keep the face static on reduced-motion screens.
function Silk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.globalCompositeOperation = "lighter";
    type Line = number[];
    function sweep(
      a: Line,
      b: Line,
      stops: [number, string][],
      count: number,
      alpha: number,
    ) {
      const g = c.createLinearGradient(0, 0, 410, 0);
      for (const [at, col] of stops) g.addColorStop(at, col);
      c.strokeStyle = g;
      c.lineWidth = 0.78;
      for (let i = 0; i < count; i++) {
        const s = i / count;
        const t = 0.5 - 0.5 * Math.cos(s * Math.PI);
        const p = a.map((v, j) => v * (1 - t) + b[j] * t);
        c.globalAlpha =
          alpha *
          (0.52 + 0.48 * Math.sin(s * Math.PI)) *
          (i % 4 === 0 ? 1.65 : 1);
        c.beginPath();
        c.moveTo(p[0], p[1]);
        for (let j = 2; j < p.length; j += 6)
          c.bezierCurveTo(
            p[j],
            p[j + 1],
            p[j + 2],
            p[j + 3],
            p[j + 4],
            p[j + 5],
          );
        c.stroke();
      }
    }
    const ice: [number, string][] = [
      [0, "#626977"],
      [0.3, "#b3c5d6"],
      [0.53, "#ffffff"],
      [0.8, "#b9c9d8"],
      [1, "#798a9e"],
    ];
    const fire: [number, string][] = [
      [0, "#8e3516"],
      [0.23, "#fe5812"],
      [0.57, "#ff4805"],
      [0.78, "#ee591b"],
      [1, "#93230b"],
    ];
    sweep(
      [-20, 120, 76, 129, 128, 270, 226, 208, 301, 162, 318, 58, 439, 61],
      [-20, 46, 70, 39, 130, 158, 227, 170, 299, 179, 366, 154, 439, 117],
      ice,
      115,
      0.17,
    );
    sweep(
      [-20, 145, 79, 101, 136, 209, 216, 174, 309, 130, 311, 40, 430, 69],
      [-20, 179, 165, 297, 216, 166, 264, 121, 312, 76, 380, 118, 430, 99],
      fire,
      136,
      0.24,
    );
    sweep(
      [-20, 62, 87, 33, 152, 197, 249, 157, 311, 130, 375, 29, 434, 18],
      [-20, 162, 99, 255, 167, 95, 259, 96, 322, 98, 372, 173, 434, 145],
      ice,
      154,
      0.24,
    );
    sweep(
      [-20, 112, 97, 221, 132, 179, 229, 121, 307, 74, 359, 70, 434, 129],
      [-20, 130, 104, 229, 152, 86, 233, 96, 321, 106, 383, 271, 434, 202],
      ice,
      110,
      0.16,
    );
    sweep(
      [-20, 142, 93, 200, 183, 111, 257, 114, 317, 116, 379, 196, 434, 218],
      [-20, 145, 68, 233, 177, 135, 238, 127, 317, 117, 359, 179, 434, 204],
      fire,
      55,
      0.26,
    );
  }, []);
  return (
    <canvas aria-hidden className="silk" ref={ref} width="820" height="520" />
  );
}
type Props = {
  s: State;
  send: Send;
  open: (x: Modal) => void;
  go: (x: Page) => void;
  now: Date;
  h24: boolean;
  band: string;
};
export function Watch({ s, send, open, go, now, h24, band }: Props) {
  const [view, setView] = useState("Wrist");
  const [screen, setScreen] = useState("Home");
  const { dock: d } = s;
  const module = s.packages.find((p) => p.id === d.id);
  const time = now
    .toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: h24 ? "h23" : "h12",
    })
    .replace(/\s[AP]M/, "");
  const date = now
    .toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    })
    .replace(",", "");
  const left = s.timer
    ? Math.max(0, Math.ceil((s.timer - now.getTime()) / 1000))
    : 0;
  const home = () => setScreen("Home");
  const apps = () => setScreen(screen === "Apps" ? "Home" : "Apps");
  const start = useRef(0);
  return (
    <section className="stage" aria-label="Interactive watch simulator">
      <div className="surface">
        <div className={"hardware " + band + " " + view}>
          <img
            className="band"
            src={import.meta.env.BASE_URL + "band.png"}
            alt=""
            draggable={false}
          />
          <div className="chassis">
            <img
              className="shell"
              src={
                import.meta.env.BASE_URL +
                (view === "Back" ? "back.png" : "watch.png")
              }
              draggable={false}
              alt="Orbit One concept in brushed titanium"
            />
            {view !== "Back" && (
              <>
                <button
                  aria-label="Crown"
                  title="Apps"
                  className="crown"
                  onClick={apps}
                />
                <button
                  aria-label="Side key"
                  title="Module dock"
                  className="side"
                  onClick={() => setScreen("Dock")}
                />
                <button
                  aria-label="Action key"
                  title="Voice memo"
                  className="actionKey"
                  onClick={() => open("Voice memo")}
                />
                <div
                  className="display"
                  onTouchStart={(e) => (start.current = e.touches[0].clientY)}
                  onTouchEnd={(e) => {
                    if (screen.startsWith("file:") || screen === "Files")
                      return;
                    const delta = e.changedTouches[0].clientY - start.current;
                    if (delta < -45) setScreen("Apps");
                    if (delta > 45) home();
                  }}
                >
                  {screen === "Home" ? (
                    <>
                      <Silk />
                      <div className="status">
                        <Wifi size="5.7cqw" />
                        <span>{date}</span>
                        <BatteryFull size="6.6cqw" />
                      </div>
                      <button
                        className="clock"
                        onClick={() => setScreen("Time")}
                        title="Open timer"
                      >
                        {time}
                      </button>
                      {(d.id || s.timer || s.job?.status === "running") && (
                        <button
                          className="complication"
                          onClick={() =>
                            s.timer
                              ? setScreen("Time")
                              : d.id
                                ? setScreen("Dock")
                                : open("Job")
                          }
                        >
                          {s.timer
                            ? duration(left)
                            : module
                              ? module.name +
                                " · " +
                                (d.running ? "Live" : "Linked")
                              : "Agent running"}
                        </button>
                      )}
                      <div className="faceActions">
                        <button aria-label="Watch apps" onClick={apps}>
                          <Grid2X2 />
                        </button>
                        <button
                          aria-label="Record voice memo"
                          onClick={() => open("Voice memo")}
                        >
                          <Mic />
                        </button>
                        <button
                          aria-label="Watch modules"
                          onClick={() => setScreen("Dock")}
                        >
                          <Boxes />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="inner">
                      <div className="watchTitle">
                        <button aria-label="Back to face" onClick={home}>
                          <ArrowLeft />
                        </button>
                        {screen.startsWith("file:") ? "File" : screen}
                      </div>
                      {screen === "Apps" && (
                        <div className="appgrid">
                          {launches.map(([name, Icon]) => (
                            <button
                              key={name}
                              onClick={() =>
                                name === "Timer"
                                  ? setScreen("Time")
                                  : open(name)
                              }
                            >
                              <Icon />
                              {name}
                            </button>
                          ))}
                          <button onClick={() => setScreen("Dock")}>
                            <Boxes />
                            Dock
                          </button>
                          <button onClick={() => setScreen("Files")}>
                            <FileText />
                            Files
                          </button>
                        </div>
                      )}
                      {screen === "Time" && (
                        <>
                          <p>
                            {s.timer
                              ? left
                                ? "Time left"
                                : "Time is up"
                              : "Local time"}
                          </p>
                          <strong>
                            {s.timer
                              ? duration(left)
                              : now.toLocaleTimeString("en-GB")}
                          </strong>
                          <button
                            className="onwatch"
                            onClick={() =>
                              s.timer
                                ? send({ type: "timer", seconds: 0 })
                                : open("Timer")
                            }
                          >
                            {s.timer ? "Clear timer" : "Set timer"}
                          </button>
                        </>
                      )}
                      {screen === "Files" && (
                        <div className="watchScroll">
                          {s.files.map((f) => (
                            <button
                              key={f.id}
                              onClick={() => setScreen("file:" + f.id)}
                            >
                              {f.title}
                              <ChevronRight />
                            </button>
                          ))}
                        </div>
                      )}
                      {screen.startsWith("file:") && (
                        <div className="watchScroll">
                          {s.files.find((f) => f.id === screen.slice(5))?.body}
                        </div>
                      )}
                      {screen === "Dock" &&
                        (!module ? (
                          <>
                            <Boxes />
                            <p>No machine attached</p>
                            <button
                              className="onwatch"
                              onClick={() => go("Modules")}
                            >
                              Browse modules
                            </button>
                          </>
                        ) : (
                          <>
                            <p>{module.name}</p>
                            <b>{d.sample || module.program}</b>
                            <button
                              className="onwatch"
                              onClick={() =>
                                send({
                                  type: d.running
                                    ? "stop"
                                    : d.loaded
                                      ? "run"
                                      : "deploy",
                                  id: d.id,
                                })
                              }
                            >
                              {d.running ? <CircleStop /> : <Play />}
                              {d.running ? "Stop" : d.loaded ? "Run" : "Deploy"}
                            </button>
                          </>
                        ))}
                    </div>
                  )}
                  <button
                    aria-label="Home"
                    className="homeBar"
                    onClick={screen === "Home" ? apps : home}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="switcher">
        {(
          [
            ["Wrist", Wrist],
            ["Core", Cpu],
            ["Back", Rotate3D],
          ] as const
        ).map(([label, Icon]) => (
          <button
            className={view === label ? "active" : ""}
            aria-pressed={view === label}
            key={label}
            onClick={() => setView(label)}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
