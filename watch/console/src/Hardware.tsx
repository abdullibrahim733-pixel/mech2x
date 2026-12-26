import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Box,
  ChevronRight,
  CircleDot,
  Download,
  Expand,
  Layers,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Watch,
  X,
} from "lucide-react";
import { layers, setup, type View } from "./viewer";
import "./hardware.css";

const offline = !!document.querySelector("#orbit-model");
const pdf = offline
  ? "docs/Orbit-One-C1.pdf"
  : import.meta.env.BASE_URL + "orbit-c1.pdf";
const cards = [
  [
    "Cover glass",
    "39 × 47 × 0.8",
    "Bonded front lens with a dark mask. The wave face represents the illuminated area underneath.",
  ],
  [
    "Touch AMOLED",
    "30.6 × 37.99 × 0.78",
    "1.78-inch GL178AMC02B candidate. CO5300 over QSPI and CST820B touch over I²C. Confirm the flex, bias rails and glass before cutting.",
  ],
  [
    "Midcase",
    "40 × 48 × 11.6",
    "A keyed frame carries the action key, USB-C opening, mic port and speaker vents. Start with printed polymer and a satin finish.",
  ],
  [
    "Main PCB",
    "35 × 41 × 1",
    "Four-layer board with an ESP32-S3 module, Wi-Fi antenna, audio, RTC, USB-C, charger and power conversion. Placement study, routing pending.",
  ],
  [
    "Battery pack",
    "23 × 29 × 4.1",
    "Space for a protected one-cell pouch plus a separate lead and protection area. Confirm maximum thickness, swelling, NTC and charge limits.",
  ],
  [
    "Contact back",
    "40 × 48 × 1.5",
    "An insulating back with eight gold lands on a separate board. Five carry the MX1 connection. A short flex runs up to the main board.",
  ],
  [
    "Wrist carrier",
    "44.8 × 52.8 × 5.8",
    "The carrier and its 22 mm strap stay on your wrist. Slide the orange fork toward the key side to release the capsule. Dimensions exclude lugs and grip.",
  ],
];
const placement = [
  ["U1", "ESP32-S3-WROOM-1U"],
  ["ANT1", "External flex antenna"],
  ["SP1", "8 Ω microspeaker"],
  ["MIC1", "Digital I²S microphone"],
  ["U4", "MAX98357A amplifier"],
  ["U2", "BQ24074 charger"],
  ["U3 · L1", "3.3 V buck-boost supply"],
  ["U5 · Y1", "RTC and crystal"],
  ["U6", "Display power, pending"],
  ["J1", "USB-C data and power"],
  ["J2–J4", "Display, cell and dock"],
  ["D1 · D2", "ESD protection"],
  ["SW1", "Side key"],
];
const moves = [
  [
    "On the wrist",
    "The capsule holds the display, processor and battery. The watch carrier holds the strap. Stop the program and turn off the body before a swap.",
  ],
  [
    "Release the fork",
    "Slide the orange U-fork 45 mm to the right. Its two blades clear the end grooves. Keep the loose fork with the wrist carrier.",
  ],
  [
    "Lift the core",
    "Lift straight up. The complete capsule leaves the strap behind. The contacts on the back are passive while undocked.",
  ],
  [
    "Align the key",
    "Move the core above the matching socket. The internal lug fits the recess on the left edge. The arm is shown as a mounting example.",
  ],
  [
    "Seat the contacts",
    "Lower the core until the floor supports it. Five spring pins meet five gold lands. Keep charging on USB-C and power the robot separately.",
  ],
  [
    "Lock and identify",
    "Slide the robot fork in fully. On the bench, power the body and check its MX1 ID before pressing Run. Add a positive detent before testing motion.",
  ],
];
const views = [
  ["Exploded", Layers],
  ["Assembled", Watch],
  ["Transfer", ArrowLeftRight],
  ["Contacts", CircleDot],
] as const;
const pins = [
  "Ground",
  "Core TX → robot RX",
  "Core RX ← robot TX",
  "Ground",
  "Seat detect → ground",
  "Spare · open",
  "Spare · open",
  "Spare · open",
];
export default function Hardware() {
  const host = useRef<HTMLDivElement>(null);
  const engine = useRef<ReturnType<typeof setup>>(undefined);
  const labels = useRef<HTMLButtonElement[]>([]);
  const [mode, setMode] = useState<View>("Exploded"),
    [spacing, space] = useState(96),
    [selected, pick] = useState("board"),
    [isolate, solo] = useState("");
  const [step, seek] = useState(0),
    [play, run] = useState(false),
    [status, setStatus] = useState("loading");
  const [showParts, parts] = useState(false);
  const ix = Math.max(0, layers.indexOf(selected)),
    stage = Math.min(5, Math.floor(step + 0.45)),
    detail = cards[ix];
  useEffect(() => {
    const target = host.current!;
    engine.current = setup(
      target,
      labels.current,
      (id) => {
        pick(id);
        parts(false);
      },
      (failure) => setStatus(failure ? "failed" : "ready"),
    );
    return () => engine.current?.dispose();
  }, []);
  useEffect(() => {
    engine.current?.set({ mode, spacing, selected, isolate, step });
  }, [mode, spacing, selected, isolate, step]);
  useEffect(() => {
    if (!play) return;
    const t0 = performance.now(),
      initial = step;
    let id = 0;
    function tick(t: number) {
      const n = Math.min(5, initial + (t - t0) / 1800);
      seek(n);
      if (n >= 5) run(false);
      else id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [play]);
  function change(m: View) {
    setMode(m);
    solo("");
    parts(false);
    run(false);
    seek(0);
  }
  function inspect(id: string) {
    pick(id);
    parts(false);
    if (isolate) solo(id);
  }
  return (
    <div className="lab">
      <div className="labHeader">
        <a href="#" className="brand">
          <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
          MECH2X
        </a>
        <div className="toolTabs">
          {views.map(([v, Icon]) => (
            <button key={v} aria-pressed={mode === v} onClick={() => change(v)}>
              <Icon />
              {v}
            </button>
          ))}
        </div>
        <a className="exit" href={offline ? pdf : "#"}>
          {offline ? (
            <>
              <Download size={16} />
              Drawings
            </>
          ) : (
            <>
              <ArrowLeft size={16} />
              Console
            </>
          )}
        </a>
      </div>
      <div className="bench">
        <div className="scene">
          <div className="rail">
            <span className="eyebrow">
              <i />
              Orbit One &nbsp;/&nbsp; C1
            </span>
            <div className="viewTools">
              <button
                title="Zoom out"
                aria-label="Zoom out"
                onClick={() => engine.current?.zoom(0.85)}
              >
                <Minus />
              </button>
              <button
                title="Zoom in"
                aria-label="Zoom in"
                onClick={() => engine.current?.zoom(1.2)}
              >
                <Plus />
              </button>
              <button
                title="Reset view"
                aria-label="Reset view"
                onClick={() => engine.current?.reset()}
              >
                <RotateCcw />
              </button>
            </div>
          </div>
          <div className="modelBox">
            <div className="canvasHolder" ref={host} />
            {status !== "ready" && (
              <div className="loading3">
                {status === "loading"
                  ? "Loading CAD assembly…"
                  : "Enable WebGL 2 to rotate the model. The drawing pack also includes fixed views."}
              </div>
            )}
            {layers.map((id, i) => (
              <button
                key={id}
                ref={(b) => {
                  if (b) labels.current[i] = b;
                }}
                onClick={() => inspect(id)}
                hidden
                className={
                  "leader " +
                  (i % 2 === 0 ? "west " : "east ") +
                  (selected === id ? "lit" : "")
                }
              >
                <span>0{i + 1}</span>
                {cards[i][0]}
                <em />
              </button>
            ))}
          </div>
          <div className="deskControls">
            {isolate ? (
              <button className="btn" onClick={() => solo("")}>
                <X />
                Show all parts
              </button>
            ) : mode === "Exploded" ? (
              <div className="slider">
                <button title="Collapse stack" onClick={() => space(0)}>
                  <Box />
                </button>
                <input
                  type="range"
                  aria-label="Explode stack"
                  value={spacing}
                  min="0"
                  max="100"
                  onChange={(e) => space(+e.target.value)}
                />
                <button title="Explode stack" onClick={() => space(100)}>
                  <Layers />
                </button>
                <b>{spacing}%</b>
              </div>
            ) : mode === "Transfer" ? (
              <div className="slider transport">
                <button
                  aria-label={play ? "Pause transfer" : "Play transfer"}
                  onClick={() => {
                    if (step >= 5) seek(0);
                    run(!play);
                  }}
                >
                  {play ? <Pause /> : <Play />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step=".01"
                  aria-label="Transfer position"
                  value={step}
                  onChange={(e) => {
                    run(false);
                    seek(+e.target.value);
                  }}
                />
                <b>0{stage + 1} / 06</b>
              </div>
            ) : (
              <button className="btn" onClick={() => change("Transfer")}>
                See transfer <ArrowRight />
              </button>
            )}
            <small>
              Drag to rotate &nbsp; · &nbsp; Scroll or pinch to zoom
            </small>
          </div>
        </div>
        <aside className="inspector">
          <div className="insider">
            <div className="line">
              <span className="eyebrow">Hardware study</span>
              <span className="version">Rev C1</span>
            </div>
            <h1>
              {mode === "Transfer"
                ? "Core transfer"
                : mode === "Contacts"
                  ? "Robot link"
                  : "Orbit One"}
            </h1>
            {mode === "Exploded" ? (
              <>
                <p>Choose a layer to inspect its fit and function.</p>
                <div className="stackList">
                  {layers.map((id, i) => (
                    <button
                      key={id}
                      aria-pressed={selected === id}
                      onClick={() => inspect(id)}
                    >
                      <span>0{i + 1}</span>
                      <b>{cards[i][0]}</b>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                <div className="partInfo">
                  <div className="line">
                    <h2>{detail[0]}</h2>
                    <button
                      aria-label="Isolate part"
                      title="Isolate part"
                      onClick={() => solo(isolate ? "" : selected)}
                    >
                      {isolate ? <X /> : <Expand />}
                    </button>
                  </div>
                  <div className="measure">{detail[1]} mm</div>
                  <p>{detail[2]}</p>
                  {selected === "board" && (
                    <button className="link" onClick={() => parts(!showParts)}>
                      {showParts ? "Hide components" : "Show components"}{" "}
                      {showParts ? <Minus /> : <Plus />}
                    </button>
                  )}
                  {selected === "board" && showParts && (
                    <div className="keyList">
                      {placement.map(([id, n]) => (
                        <div key={id}>
                          <span>{id}</span>
                          {n}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : mode === "Transfer" ? (
              <>
                <p>
                  Move the same controller between a wrist carrier and a robot
                  socket.
                </p>
                <div className="stackList steps">
                  {moves.map(([n], i) => (
                    <button
                      key={n}
                      onClick={() => {
                        seek(i);
                        run(false);
                      }}
                      aria-pressed={i === stage}
                    >
                      <span>0{i + 1}</span>
                      <b>{n}</b>
                      <ChevronRight />
                    </button>
                  ))}
                </div>
                <div className="partInfo">
                  <h2>{moves[stage][0]}</h2>
                  <p>{moves[stage][1]}</p>
                  <button
                    className="btn"
                    onClick={() => {
                      run(false);
                      if (stage === 5) change("Contacts");
                      else seek(stage + 1);
                    }}
                  >
                    {stage === 5 ? "Inspect contacts" : "Next step"}
                    <ArrowRight />
                  </button>
                </div>
              </>
            ) : mode === "Contacts" ? (
              <>
                <p>
                  Rear view. Count counterclockwise from the orange mark. The
                  robot socket mirrors these positions.
                </p>
                <div className="keyList pinList">
                  {pins.map((n, i) => (
                    <div key={i}>
                      <span>{i + 1}</span>
                      {n}
                    </div>
                  ))}
                </div>
                <div className="partInfo">
                  <h2>MX1 · 3.3 V UART</h2>
                  <p>
                    115200 baud. Eight lands on a 13.8 mm pitch circle, five
                    fitted springs. No power pins. The body announces its ID
                    every 500 ms. Missing heartbeats stop reads after 1.6
                    seconds.
                  </p>
                </div>
              </>
            ) : (
              <>
                <p>
                  The complete case lifts out as one unit. Each robot keeps its
                  own socket, power and motor controller.
                </p>
                <div className="keyList dims">
                  {[
                    ["Capsule", "40 × 48 × 13.9"],
                    ["On wrist", "15.5 thick"],
                    ["Band width", "22"],
                    ["Main PCB", "35 × 41 × 1"],
                    ["Robot socket", "44.8 × 52.8"],
                    ["Mount pattern", "28 × 38"],
                    ["Fork pull", "45"],
                  ].map(([id, n]) => (
                    <div key={id}>
                      <b>{id}</b>
                      {n} mm
                    </div>
                  ))}
                </div>
                <div className="partInfo">
                  <h2>Print a dummy first</h2>
                  <p>
                    The tray has 0.35 mm clearance per side. Check the key and
                    both fork blades on an empty gauge. The grip and strap lugs
                    project beyond the shell.
                  </p>
                </div>
              </>
            )}
            <a className="packLink" href={pdf} target="_blank" rel="noreferrer">
              <Download size={17} />
              Engineering drawings <span>PDF</span>
            </a>
            {!offline && (
              <a
                className="packLink"
                href={import.meta.env.BASE_URL + "waveshare.html"}
              >
                <Watch size={17} />
                Waveshare retrofit <span>W1 · 3D</span>
              </a>
            )}
            <small>Nominal dimensions · Bench concept only</small>
          </div>
        </aside>
      </div>
    </div>
  );
}
