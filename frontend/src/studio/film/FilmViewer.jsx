import { useEffect, useRef, useState } from "react";
import { MoveHorizontal, Pause, Play, RotateCcw } from "lucide-react";
import { api } from "../api";
import { defaultFrames, frameSource } from "./frames";
import "./film.css";

export function HomeFilm() {
  const [frames, setFrames] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    api("/film", { signal: controller.signal })
      .then(({ data }) => setFrames(data ?? defaultFrames))
      .catch(() => {
        if (!controller.signal.aborted) setFrames(defaultFrames);
      });
    return () => controller.abort();
  }, []);
  return <FilmViewer frames={frames} />;
}

export function FilmViewer({ frames, selected }) {
  const canvas = useRef(null);
  const [scene, setScene] = useState(null);
  const [status, setStatus] = useState(() => window.IntersectionObserver ? "loading" : "error");
  const [playing, setPlaying] = useState(() =>
    selected == null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const failed = status === "error";

  useEffect(() => {
    if (failed) return;
    let cancelled = false, viewer;
    const fail = () => { if (!cancelled) setStatus("error"); };
    const element = canvas.current;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting || cancelled) return;
      observer.disconnect();
      try {
        const { createScene } = await import("./scene");
        if (cancelled) return;
        viewer = await createScene(element, fail);
        if (cancelled) viewer.dispose();
        else setScene(viewer);
      } catch {
        fail();
      }
    }, { rootMargin: "200px" });
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
      viewer?.dispose();
    };
  }, [failed]);

  useEffect(() => {
    if (failed || !scene || !frames) return;
    let stale = false;
    scene.update(frames).then(() => {
      if (!stale) setStatus("ready");
    }).catch(() => {
      if (!stale) setStatus("error");
    });
    return () => { stale = true; };
  }, [scene, frames, failed]);
  useEffect(() => {
    if (selected != null) {
      scene?.focus(selected);
      setPlaying(false);
    }
  }, [scene, selected, frames]);
  useEffect(() => { scene?.play(playing); }, [playing, scene]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => { if (media.matches) setPlaying(false); };
    media.addEventListener("change", stop);
    return () => media.removeEventListener("change", stop);
  }, []);

  const toggle = playing ? "Tạm dừng cuộn phim" : "Chạy cuộn phim";
  return (
    <div className="film-viewer" data-state={status}>
      <div className="film-stage">
        {status !== "ready" && (
          <img className="film-poster" src="/images/aura-camera.webp"
            alt="Máy ảnh Aura và dải phim chân dung" fetchPriority="high" />
        )}
        {!failed && (
          <canvas ref={canvas} tabIndex={status === "ready" ? 0 : -1}
            aria-label="Máy ảnh Aura 3D. Kéo hoặc dùng các phím mũi tên để xoay. Phím Home để đặt lại." />
        )}
      </div>
      {failed ? (
        <div className="film-fallback">
          {frames?.map((frame, i) => (
            <img key={i} src={frameSource(frame)} alt={`Ảnh cuộn phim ${i + 1}`} />
          ))}
        </div>
      ) : (
        <div className="film-tools">
          <span><MoveHorizontal size={16} /> Kéo để xoay</span>
          <button type="button" aria-label={toggle} title={toggle} disabled={!scene}
            onClick={() => setPlaying(!playing)}>
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button type="button" aria-label="Đặt lại góc máy" title="Đặt lại góc máy"
            disabled={!scene} onClick={() => scene.reset()}>
            <RotateCcw size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
