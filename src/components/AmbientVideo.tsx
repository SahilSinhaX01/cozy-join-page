import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  className: string;
  poster?: string;
};

/** Decorative background video that stays hidden until actively playing so mobile browsers/WebViews never flash a play button. */
export function AmbientVideo({ src, className, poster }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.defaultMuted = true;
    el.muted = true;
    el.controls = false;
    el.setAttribute("muted", "");
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");

    const attempt = () => {
      if (!el.paused) {
        setLive(true);
        return;
      }
      void el.play().then(
        () => setLive(true),
        () => {
          // Keep hidden if the device blocks autoplay
        },
      );
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") attempt();
    };

    attempt();
    el.addEventListener("loadeddata", attempt);
    el.addEventListener("canplay", attempt);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      el.removeEventListener("loadeddata", attempt);
      el.removeEventListener("canplay", attempt);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [src]);

  return (
    <video
      ref={ref}
      className={`${className} ambient-video`}
      src={src}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      controls={false}
      disablePictureInPicture
      disableRemotePlayback
      preload="auto"
      tabIndex={-1}
      aria-hidden="true"
      data-live={live ? "true" : "false"}
      onPlaying={() => setLive(true)}
      onPause={() => {
        const el = ref.current;
        if (el && document.visibilityState === "visible") {
          void el.play().catch(() => setLive(false));
        }
      }}
    />
  );
}
