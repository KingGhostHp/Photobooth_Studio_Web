import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Upload } from "lucide-react";
import { api } from "../api";
import { Button, ErrorState } from "../UI";
import { FilmViewer } from "./FilmViewer";
import { defaultFrames, frameCrop, frameSource, prepareUpload, readPhoto } from "./frames";
import "./editor.css";

function Crop({ frame }) {
  const ref = useRef(null);
  const source = frameSource(frame);
  const [image, setImage] = useState(null);
  useEffect(() => {
    let cancelled = false;
    readPhoto(source)
      .then((photo) => { if (!cancelled) setImage(photo); })
      .catch(() => { if (!cancelled) setImage(null); });
    return () => { cancelled = true; };
  }, [source]);
  useEffect(() => {
    const ctx = ref.current.getContext("2d");
    ctx.clearRect(0, 0, 320, 400);
    if (image) ctx.drawImage(image, ...frameCrop(image.width, image.height, frame), 0, 0, 320, 400);
  }, [frame, image]);
  return <canvas ref={ref} width="320" height="400" aria-hidden="true" />;
}

export default function FilmEditor() {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [published, setPublished] = useState(false);
  const [reload, setReload] = useState(0);
  const file = useRef(null);
  useEffect(() => {
    const ctrl = new AbortController();
    api("/film", { signal: ctrl.signal })
      .then(({ data }) => {
        setSaved(data ?? defaultFrames);
        setDraft(data ?? defaultFrames);
      })
      .catch((e) => { if (!ctrl.signal.aborted) setError(e.message); });
    return () => ctrl.abort();
  }, [reload]);

  if (!draft) return error
    ? <ErrorState error={error} retry={() => { setError(""); setReload(reload + 1); }} />
    : <p>Đang tải cuộn phim…</p>;

  const frame = draft[index];
  function edit(next) {
    setError("");
    setPublished(false);
    setDraft(next);
  }
  function change(key, value) {
    const next = draft.slice();
    next[index] = { ...frame, [key]: value };
    edit(next);
  }
  function move(by) {
    const next = draft.slice();
    const target = index + by;
    [next[index], next[target]] = [next[target], next[index]];
    setIndex(target);
    edit(next);
  }
  async function upload(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length) return;
    setPublished(false);
    if (files.length > draft.length - index) {
      setError(`Từ ô này có thể thay tối đa ${draft.length - index} ảnh. Chọn ô đầu để thay cả cuộn.`);
      return;
    }
    setBusy("upload");
    try {
      const next = draft.slice();
      for (const [i, photo] of files.entries()) {
        const image = await prepareUpload(photo);
        next[index + i] = { image, x: 50, y: 50, zoom: 1 };
      }
      edit(next);
    } catch (e) {
      setError(e.name === "EncodingError" ? "Không đọc được ảnh. Vui lòng chọn lại." : e.message);
    } finally {
      setBusy("");
    }
  }
  async function publish() {
    setBusy("save");
    setError("");
    try {
      await api("/film", { method: "PUT", body: { frames: draft } });
      setPublished(true);
      setSaved(draft);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="film-editor admin-panel">
      <fieldset disabled={Boolean(busy)}>
        <legend>Ảnh trên cuộn phim</legend>
        <div className="film-slots">
          {draft.map((item, i) => (
            <button key={i} type="button" onClick={() => setIndex(i)}
              aria-pressed={index === i} aria-label={`Chọn ảnh ${i + 1}`}>
              <Crop frame={item} />
              <span>0{i + 1}</span>
            </button>
          ))}
        </div>
        <div className="film-selection">
          <strong>Ảnh {index + 1} / 6</strong>
          <button className="icon-button" disabled={index === 0} onClick={() => move(-1)}
            aria-label="Chuyển ảnh sang trái"><ArrowLeft size={15} /></button>
          <button className="icon-button" disabled={index === 5} onClick={() => move(1)}
            aria-label="Chuyển ảnh sang phải"><ArrowRight size={15} /></button>
          <input type="file" hidden ref={file} multiple accept="image/jpeg,image/png,image/webp" onChange={upload} />
          <Button busy={busy === "upload"} className="button-outline" onClick={() => file.current.click()}>
            <Upload size={14} /> Thay ảnh
          </Button>
        </div>
        <div className="film-crop">
          <Crop frame={frame} />
          <div>
            {[
              ["zoom", "Thu phóng", 1, 3, .05],
              ["x", "Ngang", 0, 100, 1],
              ["y", "Dọc", 0, 100, 1],
            ].map(([key, label, min, max, step]) => (
              <label key={key}>{label}
                <input type="range" aria-label={label} min={min} max={max} step={step}
                  value={frame[key]} onChange={(e) => change(key, e.target.valueAsNumber)} />
              </label>
            ))}
          </div>
        </div>
        <p className="muted">Chọn một hoặc nhiều ảnh từ ô đang chọn. JPG, PNG hoặc WebP tối đa 12 MB mỗi ảnh.</p>
        <div className="film-actions">
          <button className="text-link" onClick={() => edit(defaultFrames)}>Dùng 6 ảnh gốc</button>
          <Button className="button-outline" disabled={draft === saved} onClick={() => edit(saved)}>Hoàn tác</Button>
          <Button busy={busy === "save"} disabled={draft === saved} onClick={publish}>
            <Check size={14} /> Lưu cuộn phim
          </Button>
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        {published && <p className="inline-success" role="status">Đã cập nhật cuộn phim trên trang chủ.</p>}
      </fieldset>
      <FilmViewer frames={draft} selected={index} />
    </section>
  );
}
