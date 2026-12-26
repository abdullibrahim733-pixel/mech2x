import { useLayoutEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import wide from "../../launch/Orbit-One.mp4";
import widePoster from "../../launch/Orbit-One-poster.jpg";
import wideCaptions from "../../launch/Orbit-One.en.vtt?no-inline";
import vertical from "../../launch/Orbit-One-vertical.mp4";
import verticalPoster from "../../launch/Orbit-One-vertical-poster.jpg";
import verticalCaptions from "../../launch/Orbit-One-vertical.en.vtt?no-inline";

function selectFilm() {
  // Use the console's mobile breakpoint and include phones held sideways.
  // Keep this edit throughout playback, even when the device rotates.
  const mobile = matchMedia(
    "(max-width: 870px), (pointer: coarse) and (max-height: 520px)",
  ).matches;
  return mobile
    ? {
        src: vertical,
        poster: verticalPoster,
        captions: verticalCaptions,
        portrait: true,
      }
    : {
        src: wide,
        poster: widePoster,
        captions: wideCaptions,
        portrait: false,
      };
}

export function LaunchFilm({
  close,
  play,
}: {
  close: () => void;
  play: boolean;
}) {
  const [film] = useState(selectFilm);
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useLayoutEffect(() => {
    const player = video.current!;
    const overlay = dialog.current!;
    overlay.showModal();
    // A shared link opens on the poster. A play gesture starts the soundtrack.
    if (play)
      void player.play().catch(() => {
        // Native play controls remain available if the browser blocks autoplay.
      });
    return () => {
      player.pause();
      overlay.close();
    };
  }, [play]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="film-title"
      className={"filmDialog" + (film.portrait ? " portrait" : "")}
      onCancel={close}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className="filmBar">
        <h2 id="film-title">
          Orbit One <span>Launch film</span>
        </h2>
        <button
          type="button"
          className="round"
          aria-label="Close film"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <video
        ref={video}
        aria-label="Orbit One launch film"
        controls
        playsInline
        preload="none"
        poster={film.poster}
        src={film.src}
        onError={() => setFailed(true)}
      >
        <track
          kind="captions"
          srcLang="en"
          label="English"
          src={film.captions}
        />
      </video>
      {failed && (
        <p role="alert">
          Playback failed.{" "}
          <a href={film.src} download>
            Download the MP4
          </a>
        </p>
      )}
    </dialog>
  );
}
