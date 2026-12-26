import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import Markdown from "react-markdown";
import {
  Activity,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  FolderOpen,
  Cpu,
  Monitor,
  Box,
  Plus,
  Server,
  Settings,
  Smartphone,
  Upload,
  X,
  Unplug,
  Usb,
  Mic,
  Square,
  Volume2,
  Pencil,
  Trash2,
  Terminal,
  Play,
  CircleStop,
  Watch as WatchIcon,
  RotateCcw,
  Link2,
  BookOpen,
} from "lucide-react";
import { LaunchFilm } from "./LaunchFilm";
import { Watch, launches } from "./Watch";
import {
  api,
  onPages,
  duration,
  download,
  pages,
  type Action,
  type Doc,
  type Modal,
  type Page,
  type Profile,
  type State,
} from "./model";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "./style.css";

const titles = {
  Overview: "Orbit One",
  Modules: "Modules",
  Library: "Library",
  Activity: "Activity",
};
const navigation = [WatchIcon, Box, FolderOpen, Activity];
const connections = [
  ["Desktop", Monitor],
  ["VPS", Server],
  ["Phone", Smartphone],
] as const;
const blank: Doc = { title: "", body: "", kind: "Markdown" };
function RecordMemo() {
  const [phase, setPhase] = useState("Ready");
  const [url, setUrl] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function start() {
    let stream;
    try {
      setPhase("Waiting for microphone");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = (recorder.current = new MediaRecorder(stream));
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        if (alive.current) {
          setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType })));
          setPhase("Ready");
        }
      };
      r.start();
      setPhase("Recording");
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 60000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setPhase(
        "Microphone unavailable. Check site permissions and use HTTPS or localhost.",
      );
    }
  }
  return (
    <div className="memo">
      <p>
        Record up to one minute on this device. Download to keep your memo
        before closing.
      </p>
      <button
        className="record"
        aria-label={
          phase === "Recording" ? "Stop recording" : "Start recording"
        }
        disabled={phase.startsWith("Waiting")}
        onClick={() =>
          phase === "Recording" ? recorder.current?.stop() : start()
        }
      >
        {phase === "Recording" ? <Square /> : <Mic />}
      </button>
      <p role="status">{phase}</p>
      {url && (
        <>
          <audio controls src={url} />
          <a
            className="btn"
            download={
              "orbit." +
              (recorder.current?.mimeType.split("/")[1].split(";")[0] || "webm")
            }
            href={url}
          >
            <Download /> Download
          </a>
        </>
      )}
    </div>
  );
}
function App({ playFilm }: { playFilm: () => void }) {
  const [s, setState] = useState<State>();
  const [page, setPage] = useState<Page>("Overview");
  const [modal, setModal] = useState<Modal | null>(null);
  const [msg, message] = useState("");
  const [online, setOnline] = useState(false);
  const [pair, setPair] = useState(false);
  const [pairError, setPairError] = useState(false);
  const [now, setNow] = useState(new Date());
  const [h24, hours] = useState(localStorage.h24 !== "no");
  const [band, setBand] = useState(localStorage.band || "Ivory");
  const [doc, edit] = useState<Doc>(blank);
  const [editing, toggleEdit] = useState(false);
  const [target, choose] = useState("desktop");
  const [prompt, setPrompt] = useState("");
  const [selected, select] = useState("");
  const [seconds, chooseSeconds] = useState(300);
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("10:00");
  function toMinutes(value: string) {
    const [h, m] = value.split(":").map(Number);
    return h * 60 + m;
  }
  const interval = (toMinutes(to) - toMinutes(from) + 1440) % 1440;
  const [query, search] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  const toastTimer = useRef<number>(0);
  function toast(text: string) {
    message(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => message(""), 4000);
  }
  async function sync(action?: Action) {
    if (!action && document.hidden) return false;
    const id = ++request.current;
    try {
      const state = await api(action);
      if (id === request.current) {
        setState(state);
        setOnline(true);
        setPair(false);
      }
      return true;
    } catch (e) {
      const text = (e as Error).message;
      if (text === "Pair this console") {
        setPair(true);
        setState(undefined);
      } else if (!action) setOnline(false);
      if (action) toast(text);
      return false;
    }
  }
  useEffect(() => {
    sync();
    const poll = window.setInterval(() => sync(), 1600);
    const clock = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  function close() {
    setModal(null);
    window.speechSynthesis?.cancel();
  }
  function open(m: Modal) {
    setModal(m);
  }
  function go(p: Page) {
    close();
    setPage(p);
    search("");
    window.scrollTo(0, 0);
  }
  function openDoc(f: Doc, editing = false) {
    edit(f);
    toggleEdit(editing);
    open("Document");
  }
  if (!s)
    return (
      <main className="loading">
        <img
          src={import.meta.env.BASE_URL + "mark.svg"}
          width="56"
          alt="Mech2x"
        />
        <h1>{pair ? "Pair this console" : "Orbit One"}</h1>
        {pair ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sessionStorage.orbitKey = new FormData(e.currentTarget).get(
                "key",
              );
              sync().then((ok) => {
                setPairError(!ok);
              });
            }}
          >
            {pairError && <p>Check the access token and try again.</p>}
            <input
              name="key"
              type="password"
              placeholder="Bridge access token"
              required
            />
            <button className="btn">Connect</button>
          </form>
        ) : (
          <p>
            Connecting to desktop bridge…
            <br />
            Start the bridge with <code>npm start</code>.
          </p>
        )}
      </main>
    );
  const { dock: d, usb, job } = s;
  const machine = s.packages.find((p) => p.id === d.id);
  const featured =
    machine || s.packages.find((p) => p.id === selected) || s.packages[0];
  const running = job?.status === "running" || job?.status === "stopping";
  const until = s.timer
    ? Math.max(0, Math.ceil((s.timer - now.getTime()) / 1000))
    : 0;
  async function importFile(file: File | undefined) {
    if (!file) return;
    try {
      if (file.size > 64000) throw Error("Choose a smaller file");
      const content = await file.text();
      if (page === "Modules") {
        const profile = JSON.parse(content);
        if (await sync({ type: "package", profile }))
          toast("Program installed · " + profile.program);
      } else {
        if (content.length > 16000) throw Error("Maximum 16,000 characters");
        openDoc(
          {
            title: file.name.slice(0, 90),
            kind: /\.md$/i.test(file.name) ? "Markdown" : "Text",
            body: content,
          },
          true,
        );
      }
    } catch (e) {
      toast((e as Error).message);
    }
  }
  function moduleControls(p: Profile) {
    if (d.id !== p.id)
      return (
        <button
          className="btn"
          onClick={async () => {
            if (await sync({ type: "attach", id: p.id })) {
              select(p.id);
              toast("Identified " + p.name + " · simulator");
            }
          }}
          disabled={!!d.id}
        >
          <Link2 />
          Attach
        </button>
      );
    return (
      <div className="buttons">
        <button
          className="btn"
          onClick={() =>
            sync({
              type: d.running ? "stop" : d.loaded ? "run" : "deploy",
              id: p.id,
            })
          }
        >
          {d.running ? <CircleStop /> : d.loaded ? <Play /> : <Upload />}
          {d.running ? "Stop" : d.loaded ? "Run" : "Deploy"}
        </button>
        <button
          title="Detach"
          aria-label="Detach"
          className="round"
          onClick={() => sync({ type: "detach" })}
        >
          <Unplug />
        </button>
      </div>
    );
  }
  const importer = (
    <label className="btn light">
      <Upload />
      Import
      <input
        hidden
        type="file"
        accept={page === "Modules" ? ".json" : ".md,.txt"}
        onChange={(e) => {
          importFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
  return (
    <>
      <header>
        <div className="headerIn">
          <button className="brand" onClick={() => go("Overview")}>
            <img src={import.meta.env.BASE_URL + "mark.svg"} alt="" />
            MECH2X
          </button>
          <nav>
            {pages.map((p, i) => {
              const Icon = navigation[i];
              return (
                <button
                  key={p}
                  onClick={() => go(p)}
                  className={page === p ? "chosen" : ""}
                >
                  <Icon />
                  {p}
                </button>
              );
            })}
            <button onClick={() => (location.hash = "hardware")}>
              <Cpu />
              Hardware
            </button>
          </nav>
          <div className="tools">
            <button onClick={() => open("Desktop")} className="online">
              <i className={online ? "green" : ""} />
              {onPages
                ? "Browser demo"
                : online
                  ? "Bridge online"
                  : "Reconnecting"}
            </button>
            <button
              aria-label="Settings"
              className="round"
              onClick={() => open("Settings")}
            >
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className={page === "Overview" ? "overview" : "workspace"}>
        {page === "Overview" && (
          <Watch
            s={s}
            send={sync}
            open={open}
            go={go}
            now={now}
            h24={h24}
            band={band}
          />
        )}
        <section className="panel">
          <div className="heading">
            <h1>{titles[page]}</h1>
            {page === "Overview" ? (
              <>
                <button className="badge" onClick={() => open("USB watch")}>
                  <i />
                  Simulator
                </button>
                <button
                  className="btn filmTrigger"
                  aria-haspopup="dialog"
                  onClick={playFilm}
                >
                  <Play aria-hidden="true" size={15} fill="currentColor" />
                  Watch film
                </button>
              </>
            ) : (
              <div className="buttons">
                {page !== "Activity" && importer}
                {page === "Library" && (
                  <button className="btn" onClick={() => openDoc(blank, true)}>
                    <Plus />
                    New
                  </button>
                )}
              </div>
            )}
          </div>
          {page === "Overview" ? (
            <>
              <div className="group">
                <h2>Connections</h2>
                <div className="card">
                  {connections.map(([name, Icon], i) => {
                    const connected =
                      !onPages &&
                      [
                        online,
                        Boolean(
                          s.vps &&
                          job?.target === "vps" &&
                          job.status === "complete",
                        ),
                        online && s.phone,
                      ][i];
                    return (
                      <button
                        className="row"
                        key={name}
                        onClick={() => {
                          choose(name === "VPS" ? "vps" : "desktop");
                          open(name);
                        }}
                      >
                        <span className="pict">
                          <Icon />
                        </span>
                        <b>{name}</b>
                        <span
                          className={"detail " + (connected ? "connected" : "")}
                        >
                          <i className={connected ? "green" : ""} />
                          {onPages
                            ? "Local setup"
                            : connected
                              ? i === 1
                                ? "Last check OK"
                                : "Connected"
                              : i === 1
                                ? s.vps
                                  ? "Configured"
                                  : "Not configured"
                                : s.origin
                                  ? "Pair device"
                                  : "Not paired"}
                        </span>
                        <ChevronRight className="chevron" />
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="group">
                <h2>Quick actions</h2>
                <div className="shortcuts">
                  {launches.map(([name, Icon]) => (
                    <button
                      key={name}
                      className="card"
                      onClick={() => {
                        choose("desktop");
                        open(name);
                      }}
                    >
                      <Icon />
                      {name === "Timer" && s.timer ? duration(until) : name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="group">
                <div className="line">
                  <h2>Module dock</h2>
                  <button className="link" onClick={() => go("Modules")}>
                    View all <ArrowRight />
                  </button>
                </div>
                <div className="card feature">
                  <button className="machine" onClick={() => go("Modules")}>
                    <img
                      src={import.meta.env.BASE_URL + featured.id + ".png"}
                      alt=""
                    />
                    <span>
                      <b>{featured.name}</b>
                      <small>
                        {d.id
                          ? d.running
                            ? d.sample || "Running"
                            : d.loaded
                              ? "Ready to run"
                              : "Attached · Deploy program"
                          : featured.program}
                      </small>
                    </span>
                  </button>
                  {moduleControls(featured)}
                </div>
              </div>
            </>
          ) : page === "Modules" ? (
            <>
              <p>
                Attach a simulated body, deploy its program and run the sensor
                loop. Only one body can use the core at a time.
              </p>
              <div className="machines">
                {s.packages.map((p) => (
                  <article
                    key={p.id}
                    className={"card " + (d.id === p.id ? "attached" : "")}
                  >
                    <div className="line">
                      <span className="key">
                        {p.id} · v{p.version}
                      </span>
                      <button
                        className="round"
                        aria-label={"Export " + p.name}
                        title="Export program"
                        onClick={() =>
                          download(p.id + ".json", JSON.stringify(p, null, 2))
                        }
                      >
                        <Download />
                      </button>
                    </div>
                    <img
                      src={import.meta.env.BASE_URL + p.id + ".png"}
                      alt=""
                    />
                    <h2>{p.name}</h2>
                    <b>{p.program}</b>
                    <p>{p.description}</p>
                    <div className="sample">
                      {d.id === p.id
                        ? (d.running ? "Live · " : "") +
                          (d.sample || (d.loaded ? "Ready" : "Attached")) +
                          " · " +
                          d.ticks +
                          " reads"
                        : p.steps.join(" → ")}
                    </div>
                    <div className="line">
                      {moduleControls(p)}
                      {usb.online && (
                        <button
                          onClick={() =>
                            sync({ type: "usb", op: "load", id: p.id })
                          }
                          className="link"
                        >
                          <Usb /> Send
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <p>
                Export a JSON program to change its name, version or sensor
                sequence. Import replaces that body’s program.{" "}
                <button className="link" onClick={() => open("USB watch")}>
                  USB bench <ArrowUpRight />
                </button>
              </p>
            </>
          ) : page === "Library" ? (
            <>
              <input
                className="search"
                type="search"
                placeholder="Search notes and prompts"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <div className="card">
                {s.files
                  .filter((f) =>
                    (f.title + f.body)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )
                  .map((f) => (
                    <button
                      className="row"
                      key={f.id}
                      onClick={() => openDoc(f)}
                    >
                      <span className="pict">
                        {f.kind === "Prompt" ? (
                          <Terminal />
                        ) : f.kind === "Text" ? (
                          <FileText />
                        ) : (
                          <BookOpen />
                        )}
                      </span>
                      <b>{f.title}</b>
                      <small>{f.kind}</small>
                      <ChevronRight />
                    </button>
                  ))}
                <div className="empty">No matching files</div>
              </div>
            </>
          ) : (
            <>
              {job && (
                <button className="card row" onClick={() => open("Job")}>
                  <Terminal />
                  <b>
                    {job.tool} · {job.target}
                  </b>
                  {job.status}
                  <ChevronRight />
                </button>
              )}
              <p>
                {onPages
                  ? "Recent activity in this browser demo."
                  : "Recent activity since the desktop bridge started."}
              </p>
              <div className="card">
                {s.events.map((e) => (
                  <div key={e.id} className="row">
                    <Clock3 />
                    <b>{e.message}</b>
                    <small>{new Date(e.at).toLocaleTimeString()}</small>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
      <dialog
        ref={dialog}
        onCancel={close}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div className="dialogIn">
          <div className="line">
            <h2>
              {modal === "Document"
                ? editing
                  ? doc.id
                    ? "Edit file"
                    : "New file"
                  : doc.title
                : modal}
            </h2>
            <button aria-label="Close" className="round" onClick={close}>
              <X />
            </button>
          </div>
          {modal === "Settings" && (
            <>
              <label>
                Simulator strap
                <select
                  value={band}
                  onChange={(e) =>
                    setBand((localStorage.band = e.target.value))
                  }
                >
                  <option>Ivory</option>
                  <option>Graphite</option>
                  <option>Clay</option>
                </select>
              </label>
              <label className="line">
                24-hour clock
                <input
                  type="checkbox"
                  checked={h24}
                  onChange={(e) => {
                    hours(e.target.checked);
                    localStorage.h24 = e.target.checked ? "yes" : "no";
                  }}
                />
              </label>
              <button className="row" onClick={() => open("USB watch")}>
                <Usb />
                <b>USB watch</b>
                {usb.online ? "Online" : "Offline"}
                <ChevronRight />
              </button>
              <p>
                Orbit One · ESP32-S3 · 2.06″ AMOLED
                <br />
                The case and eight-contact back are design concepts. The
                simulator uses this browser’s clock and audio.
              </p>
              {!onPages && sessionStorage.orbitKey && (
                <button
                  className="btn light"
                  onClick={() => {
                    sessionStorage.removeItem("orbitKey");
                    location.reload();
                  }}
                >
                  Unpair this browser
                </button>
              )}
            </>
          )}
          {onPages && modal === "Desktop" && (
            <>
              <p>
                Orbit One is running in this browser. Notes, prompts and module
                changes stay in this tab until you close it. Download anything
                you want to keep.
              </p>
              <p>
                Use the local desktop bridge for USB, VPS and agent commands.
              </p>
              <a
                className="btn"
                href="https://github.com/abdullibrahim733-pixel/mech2x#try-the-watch"
                target="_blank"
                rel="noreferrer"
              >
                Local setup <ArrowUpRight />
              </a>
            </>
          )}
          {!onPages && modal === "Desktop" && (
            <>
              <p>
                {online ? "Connected to " + s.host : "Waiting for desktop"} ·{" "}
                {s.agents ? "Agent access enabled" : "Agent access off"}
              </p>
              <p>
                Notes, timers and programs sync through this bridge. Enable
                model jobs on a trusted desktop with{" "}
                <code>ORBIT_AGENTS=1 npm start</code>.
              </p>
              <button className="btn" onClick={() => go("Activity")}>
                View activity <ArrowRight />
              </button>
            </>
          )}
          {modal === "Phone" && (
            <>
              {s.origin ? (
                <p>
                  Open <b>{s.origin}</b> on your phone and enter your access
                  token. The phone shares this library, timer, jobs and module
                  dock.
                </p>
              ) : (
                <p>
                  For phone access, put the bridge behind a private HTTPS proxy.
                  Set <code>ORBIT_ORIGIN</code> and <code>ORBIT_TOKEN</code> on
                  the desktop, then open that address on your phone. Setup
                  details are in the project README.
                </p>
              )}
              <button className="btn" onClick={close}>
                Done
              </button>
            </>
          )}
          {modal === "VPS" && (
            <>
              {s.vps ? (
                <>
                  <p>SSH alias · {s.vps}</p>
                  <button
                    className="btn"
                    disabled={running}
                    onClick={async () => {
                      if (await sync({ type: "job", tool: "probe" }))
                        open("Job");
                    }}
                  >
                    Check connection
                  </button>
                  <p>
                    Send all notes, prompts and programs to this server. This
                    replaces its previous copy at{" "}
                    <code>~/.mech2x/library.json</code>.
                  </p>
                  <button
                    className="btn light"
                    disabled={running}
                    onClick={async () => {
                      if (
                        confirm(
                          "Replace the library snapshot on " + s.vps + "?",
                        ) &&
                        (await sync({ type: "job", tool: "backup" }))
                      )
                        open("Job");
                    }}
                  >
                    <Upload />
                    Sync library to VPS
                  </button>
                </>
              ) : (
                <p>
                  Set up a trusted SSH alias on the desktop and restart the
                  bridge with <code>ORBIT_VPS=my-vps npm start</code>. You can
                  then check uptime and send agent jobs to that host.
                </p>
              )}
            </>
          )}
          {modal === "USB watch" && (
            <>
              <p>Waveshare ESP32-S3 Touch AMOLED 2.06</p>
              {usb.online ? (
                <>
                  <pre>{usb.status}</pre>
                  <p>{usb.note}</p>
                  <div className="buttons">
                    {["TEST", "RUN", "STOP"].map((op) => (
                      <button
                        key={op}
                        className="btn"
                        onClick={() => sync({ type: "usb", op })}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                  <button className="link" onClick={() => go("Modules")}>
                    Choose program <ArrowRight />
                  </button>
                </>
              ) : (
                <p>
                  {usb.configured
                    ? "Waiting for an ORBIT1 heartbeat. Check Activity for serial errors."
                    : "The watch on screen is a simulator. Flash the board using the firmware guide, then start the bridge with ORBIT_USB set to its serial device."}
                </p>
              )}
            </>
          )}
          {modal === "Timer" && (
            <>
              <div className="bigTime">
                {duration(s.timer ? until : seconds)}
              </div>
              {!s.timer && (
                <>
                  <div className="buttons">
                    {[1, 5, 15, 25].map((m) => (
                      <button
                        key={m}
                        className={"btn " + (seconds === m * 60 ? "" : "light")}
                        onClick={() => chooseSeconds(m * 60)}
                      >
                        {m} min
                      </button>
                    ))}
                  </div>
                  <label>
                    Seconds
                    <input
                      type="number"
                      min="1"
                      max="86400"
                      value={seconds || ""}
                      onChange={(e) => chooseSeconds(Number(e.target.value))}
                    />
                  </label>
                  <details className="calc">
                    <summary>Calculate a time interval</summary>
                    <div className="line">
                      <label>
                        Start
                        <input
                          aria-label="Start time"
                          type="time"
                          value={from}
                          onChange={(e) => setFrom(e.target.value)}
                        />
                      </label>
                      <label>
                        End
                        <input
                          aria-label="End time"
                          type="time"
                          value={to}
                          onChange={(e) => setTo(e.target.value)}
                        />
                      </label>
                    </div>
                    {from && to && (
                      <div className="line">
                        <b>
                          {Math.floor(interval / 60)}h {interval % 60}m
                          {to < from ? " · overnight" : ""}
                        </b>
                        <button
                          className="btn light"
                          disabled={!interval}
                          onClick={() => chooseSeconds(interval * 60)}
                        >
                          Use duration
                        </button>
                      </div>
                    )}
                  </details>
                </>
              )}
              <button
                className="btn"
                disabled={!s.timer && seconds < 1}
                onClick={async () => {
                  if (
                    await sync({
                      type: "timer",
                      seconds: s.timer ? 0 : seconds,
                    })
                  )
                    close();
                }}
              >
                {s.timer ? (
                  <>
                    <RotateCcw />
                    Clear timer
                  </>
                ) : (
                  <>
                    <Play />
                    Start timer
                  </>
                )}
              </button>
            </>
          )}
          {modal === "Voice memo" && <RecordMemo />}
          {(modal === "Codex" || modal === "Claude Code") && (
            <>
              <label>
                Run on
                <select value={target} onChange={(e) => choose(e.target.value)}>
                  <option value="desktop">Desktop</option>
                  <option value="vps" disabled={!s.vps}>
                    VPS
                  </option>
                </select>
              </label>
              <label>
                Prompt
                <textarea
                  placeholder="What should the agent do?"
                  value={prompt}
                  maxLength={16000}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </label>
              {!s.agents ? (
                <p>
                  Agent jobs are off. Start the local desktop bridge with{" "}
                  <code>ORBIT_AGENTS=1 npm start</code> to use your installed
                  CLI. You can still save prompts.
                </p>
              ) : (
                <p>
                  This sends your prompt to {modal} using the selected host’s
                  account. Usage charges may apply.
                </p>
              )}
              <div className="buttons">
                <button
                  className="btn light"
                  onClick={() =>
                    openDoc(
                      {
                        title: modal + " prompt",
                        kind: "Prompt",
                        body: prompt,
                      },
                      true,
                    )
                  }
                >
                  Save prompt
                </button>
                {running ? (
                  <button className="btn" onClick={() => open("Job")}>
                    Current job
                  </button>
                ) : (
                  <button
                    className="btn"
                    disabled={!s.agents || !prompt.trim()}
                    onClick={async () => {
                      if (
                        await sync({
                          type: "job",
                          target,
                          prompt,
                          tool: modal === "Codex" ? "codex" : "claude",
                        })
                      )
                        open("Job");
                    }}
                  >
                    <Play />
                    Run
                  </button>
                )}
              </div>
            </>
          )}
          {modal === "Job" && job && (
            <>
              <p>
                {job.tool} · {job.target} · {job.status}
              </p>
              <pre>{job.output || "No output yet"}</pre>
              {running && (
                <button
                  className="btn"
                  onClick={() => sync({ type: "cancel" })}
                >
                  <Square />
                  Stop job
                </button>
              )}
            </>
          )}
          {modal === "Document" &&
            (editing ? (
              <>
                <input
                  aria-label="File name"
                  placeholder="File name"
                  value={doc.title}
                  maxLength={90}
                  onChange={(e) => edit({ ...doc, title: e.target.value })}
                />
                <select
                  aria-label="File type"
                  value={doc.kind}
                  onChange={(e) =>
                    edit({ ...doc, kind: e.target.value as Doc["kind"] })
                  }
                >
                  <option>Markdown</option>
                  <option>Prompt</option>
                  <option>Text</option>
                </select>
                <textarea
                  value={doc.body}
                  placeholder="Write here…"
                  maxLength={16000}
                  onChange={(e) => edit({ ...doc, body: e.target.value })}
                />
                <button
                  className="btn"
                  disabled={!doc.title.trim()}
                  onClick={async () => {
                    if (await sync({ type: "save", file: doc })) {
                      close();
                      toast("Saved to Library");
                    }
                  }}
                >
                  Save
                </button>
              </>
            ) : (
              <>
                <div className="reader">
                  {doc.kind === "Markdown" ? (
                    <Markdown
                      skipHtml
                      components={{
                        img: () => null,
                        a: ({ children }) => <span>{children}</span>,
                      }}
                    >
                      {doc.body}
                    </Markdown>
                  ) : (
                    <pre>{doc.body}</pre>
                  )}
                </div>
                <div className="buttons">
                  <button className="btn" onClick={() => toggleEdit(true)}>
                    <Pencil />
                    Edit
                  </button>
                  <button
                    aria-label="Download file"
                    className="round"
                    onClick={() =>
                      download(
                        doc.title +
                          (/\.(txt|md)$/i.test(doc.title)
                            ? ""
                            : doc.kind === "Markdown"
                              ? ".md"
                              : ".txt"),
                        doc.body,
                      )
                    }
                  >
                    <Download />
                  </button>
                  {"speechSynthesis" in window && (
                    <button
                      aria-label="Read aloud"
                      className="round"
                      onClick={() => {
                        if (speechSynthesis.speaking) speechSynthesis.cancel();
                        else
                          speechSynthesis.speak(
                            new SpeechSynthesisUtterance(doc.body),
                          );
                      }}
                    >
                      <Volume2 />
                    </button>
                  )}
                  <button
                    aria-label="Delete file"
                    className="round"
                    onClick={async () => {
                      if (
                        confirm("Delete " + doc.title + "?") &&
                        (await sync({ type: "delete", id: doc.id }))
                      )
                        close();
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
                {usb.online && (
                  <button
                    className="btn light"
                    onClick={async () => {
                      if (await sync({ type: "usb", op: "pin", id: doc.id }))
                        open("USB watch");
                    }}
                  >
                    <Usb />
                    Pin to watch · 768 ASCII characters
                  </button>
                )}
                {doc.kind === "Prompt" && (
                  <div className="buttons">
                    {(["Codex", "Claude Code"] as const).map((m) => (
                      <button
                        className="btn light"
                        key={m}
                        onClick={() => {
                          setPrompt(doc.body);
                          choose("desktop");
                          open(m);
                        }}
                      >
                        {m}
                        <ArrowUpRight />
                      </button>
                    ))}
                  </div>
                )}
              </>
            ))}
          {msg && (
            <div role="status" className="feedback">
              {msg}
            </div>
          )}
        </div>
      </dialog>
      {msg && !modal && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </>
  );
}
const Hardware = lazy(() => import("./Hardware"));
function Root() {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      set(location.hash);
      if (location.hash !== "#film") window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  function playFilm() {
    history.pushState({ playFilm: true }, "", "#film");
    set("#film");
  }
  function closeFilm() {
    if (history.state?.playFilm) {
      history.back();
    } else {
      // A direct link has no simulator history entry to go back to.
      history.replaceState(null, "", location.pathname + location.search);
      set("");
    }
  }
  return hash === "#hardware" ? (
    <Suspense fallback={<div className="loading">Orbit One</div>}>
      <Hardware />
    </Suspense>
  ) : (
    <>
      <App playFilm={playFilm} />
      {hash === "#film" && (
        <LaunchFilm close={closeFilm} play={!!history.state?.playFilm} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
