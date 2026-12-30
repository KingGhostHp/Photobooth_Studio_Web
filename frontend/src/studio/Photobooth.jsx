import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, RotateCcw } from "lucide-react";
import { images, money } from "./api";
import { Button, Empty, Eyebrow } from "./UI";
import { startPrint } from "./printStrip";
import "./photobooth.css";

const heritage = "pb-co-phuc-strip";
const frames = new Map([
  [heritage, ["#6b201e", "#f2d496"]],
  ["pb-korean-4cut", ["#fffaf0", "#795926"]],
  ["pb-y2k-cyber", ["#f2a8c7", "#571d3b"]],
]);

function palette(id) {
  const [paper, ink] = frames.get(id) ?? ["#35463d", "#f7edd7"];
  return { "--frame-paper": paper, "--frame-ink": ink };
}

function PrintPreview({ concept, number }) {
  const [edition, setEdition] = useState(0);
  const strip = useRef(null);
  useEffect(() => {
    const shots = [concept.image || images.heritage, images.aodai, images.suit, images.heritage];
    return startPrint(strip.current, concept, number, shots, images.heritage);
  }, [concept, number, edition]);
  return (
    <div className="booth-preview" style={palette(concept.id)}>
      <div className="printer-slot" />
      <div className="printer-feed">
        <canvas
          key={edition}
          ref={strip}
          className="concept-print"
          width="900"
          height="1440"
          role="img"
          aria-label={`Dải 4 ảnh minh họa cho ${concept.name}`}
        />
      </div>
      <small>Ảnh minh họa</small>
      <button className="print-again" type="button" onClick={() => setEdition(n => n + 1)}>
        <RotateCcw size={14} /> In thử lại
      </button>
    </div>
  );
}

export default function Photobooth({ catalog, onAdd }) {
  const [selectedId, setSelectedId] = useState(null);
  const concepts = catalog.photobooth;
  // Open on the burgundy frame when present. New studio concepts keep their API order.
  const first = concepts.find(item => item.id === heritage);
  const options = first ? [first, ...concepts.filter(item => item !== first)] : concepts;
  const selected = options.find(item => item.id === selectedId) ?? options[0];
  if (!selected) {
    return (
      <Empty title="Concept đang được chuẩn bị">
        Aura sẽ cập nhật concept mới tại đây.
      </Empty>
    );
  }
  return (
    <div className="container booth-layout">
      <PrintPreview key={selected.id} concept={selected} number={options.indexOf(selected) + 1} />
      <div className="booth-options">
        <Eyebrow>AURA PHOTOBOOTH　/　04 CUTS</Eyebrow>
        <h1>Chọn khung, <i>giữ khoảnh khắc.</i></h1>
        <div className="booth-choices" role="group" aria-label="Chọn concept Photobooth">
          {options.map(concept => (
            <button
              className="concept-option"
              key={concept.id}
              type="button"
              style={palette(concept.id)}
              aria-pressed={selected === concept}
              onClick={() => setSelectedId(concept.id)}
            >
              <span className="frame-swatch" />
              <span>{concept.name}</span>
              <span>{money(concept.price)}</span>
              <span className="frame-check">{selected === concept && <Check size={13} />}</span>
            </button>
          ))}
        </div>
        <div className="booth-action">
          <Button onClick={() => onAdd({
            type: "photobooth",
            id: selected.id,
            name: selected.name,
            image: selected.image,
            quantity: 1,
          })}>
            Chọn ngày &amp; ca chụp
            <span aria-live="polite">{money(selected.price)}</span>
            <ArrowUpRight size={18} />
          </Button>
        </div>
        <details className="booth-perks">
          <summary>Chi tiết concept và quyền lợi <ChevronDown size={16} /></summary>
          <p>{selected.description}</p>
          {selected.perks?.map(perk => (
            <span key={perk}><Check size={14} />{perk}</span>
          ))}
        </details>
      </div>
    </div>
  );
}
