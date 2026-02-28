"use client";

import { useEffect, useRef } from "react";

function useDraggable(zIndexCounter: React.RefObject<number>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = ref.current;
    if (!card) return;

    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "BUTTON") return;

      zIndexCounter.current++;
      card.style.zIndex = String(zIndexCounter.current);

      const startX = e.clientX;
      const startY = e.clientY;

      const parent = (card.offsetParent as HTMLElement) || document.documentElement;
      const parentRect = parent.getBoundingClientRect();
      const rect = card.getBoundingClientRect();

      const initialLeft = rect.left - parentRect.left;
      const initialTop = rect.top - parentRect.top;

      card.style.left = `${initialLeft}px`;
      card.style.top = `${initialTop}px`;
      card.style.right = "auto";
      card.style.bottom = "auto";

      document.body.style.userSelect = "none";

      const onMouseMove = (ev: MouseEvent) => {
        card.style.left = `${initialLeft + ev.clientX - startX}px`;
        card.style.top = `${initialTop + ev.clientY - startY}px`;
      };

      const onMouseUp = () => {
        document.body.style.userSelect = "";
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };

      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    };

    card.addEventListener("mousedown", onMouseDown);
    return () => card.removeEventListener("mousedown", onMouseDown);
  }, [zIndexCounter]);

  return ref;
}

const DOT_KEYS = ["first", "second", "third", "fourth", "fifth"] as const;

function Dots({ filled, total = 5 }: { filled: number; total?: number }) {
  return (
    <div className="flex gap-[6px]">
      {DOT_KEYS.slice(0, total).map((key, i) => (
        <div
          key={key}
          style={{
            width: 5,
            height: 5,
            borderRadius: "50%",
            border: "1px solid var(--ink-color)",
            backgroundColor: i < filled ? "var(--ink-color)" : "transparent",
            flexShrink: 0,
          }}
        />
      ))}
    </div>
  );
}

const cardBase =
  "spec-card absolute flex flex-col border border-(--ink-color) rounded-[2px] select-none cursor-grab active:cursor-grabbing";

// backgroundColor, backdropFilter, and box-shadow come from .spec-card in globals.css
const cardBg: React.CSSProperties = {};

const labelStyle: React.CSSProperties = {
  fontFamily: "var(--mono-font)",
  fontSize: 8,
  fontWeight: 400,
  textTransform: "uppercase",
  letterSpacing: 1,
  marginBottom: 6,
  opacity: 0.7,
};

const valueStyle: React.CSSProperties = {
  fontSize: 13,
  fontFamily: "var(--font-main)",
  fontStyle: "italic",
  fontWeight: 600,
};

const titleLabelStyle: React.CSSProperties = {
  fontFamily: "var(--mono-font)",
  fontSize: 8,
  textTransform: "uppercase",
  letterSpacing: 2,
  opacity: 0.7,
  marginBottom: 6,
};

const titleMainStyle: React.CSSProperties = {
  fontFamily: "var(--font-main)",
  fontSize: 18,
  fontWeight: 400,
  lineHeight: 1.1,
  letterSpacing: "-0.02em",
};

const footerDateStyle: React.CSSProperties = {
  fontFamily: "var(--mono-font)",
  fontWeight: 400,
  fontSize: 10,
  textTransform: "uppercase",
  letterSpacing: 1,
};

const footerWeightStyle: React.CSSProperties = {
  fontFamily: "var(--font-main)",
  fontStyle: "italic",
  fontSize: 11,
};

const footerBg: React.CSSProperties = {
  background: "rgba(189, 75, 40, 0.05)",
};

export default function ComingSoon() {
  const zCounter = useRef(100);
  const mainCard = useDraggable(zCounter);
  const card1 = useDraggable(zCounter);
  const card2 = useDraggable(zCounter);
  const card3 = useDraggable(zCounter);
  const card4 = useDraggable(zCounter);

  return (
    <div
      className="relative w-full h-screen overflow-hidden"
      style={{
        backgroundColor: "var(--bg-color)",
        color: "var(--ink-color)",
        backgroundImage: `
          radial-gradient(circle at 70% 30%, rgba(255, 110, 50, 0.4) 0%, transparent 40%),
          radial-gradient(circle at 20% 80%, rgba(255, 110, 50, 0.15) 0%, transparent 40%)
        `,
      }}
    >
      {/* Grid canvas */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-multiply"
        style={{
          opacity: 0.5,
          backgroundImage: `
            linear-gradient(to right, var(--ink-faint) 1px, transparent 1px),
            linear-gradient(to bottom, var(--ink-faint) 1px, transparent 1px)
          `,
          backgroundSize: "var(--grid-size) var(--grid-size)",
        }}
      />

      {/* ── Main Card ── */}
      <div
        ref={mainCard}
        className={cardBase}
        style={{
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          zIndex: 100,
          width: 400,
          boxShadow: "0 20px 60px -10px rgba(189, 75, 40, 0.4)",
        }}
      >
        {/* Header */}
        <div className="grid border-b border-(--ink-color)" style={{ gridTemplateColumns: "100px 1fr" }}>
          <div
            className="flex items-center justify-center border-r border-(--ink-color) py-4 relative"
            style={{ fontFamily: "var(--font-main)", fontSize: 64, fontStyle: "italic", fontWeight: 400, letterSpacing: "-1px" }}
          >
            Pf
            <sup style={{ fontFamily: "var(--mono-font)", fontSize: 9, position: "absolute", top: 12, right: 8, fontWeight: 400, opacity: 0.8 }}>
              24
            </sup>
          </div>
          <div className="p-3 flex flex-col justify-center">
            <span style={titleLabelStyle}>System Status</span>
            <span style={titleMainStyle}>
              Portfolio Update
              <br />
              v2.0 Beta
            </span>
          </div>
        </div>

        {/* Visual data */}
        <div
          className="flex items-center justify-center border-b border-(--ink-color) overflow-hidden relative"
          style={{ height: 180, background: "linear-gradient(180deg, rgba(189,75,40,0.05) 0%, rgba(189,75,40,0) 100%)" }}
        >
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #ff8c42 0%, var(--ink-color) 100%)",
              boxShadow: "inset 0 0 20px rgba(0,0,0,0.2)",
              animation: "rotate 30s infinite linear",
            }}
          />
        </div>

        {/* Specs grid */}
        <div className="grid grid-cols-2">
          {[
            { label: "Discipline", value: "Creative Eng." },
            { label: "Location", value: "New York, NY" },
            { label: "Availability", value: "Limited Q4" },
            { label: "Stack", value: "React / WebGL" },
          ].map((item, i) => (
            <div
              key={item.label}
              className={`p-3 flex flex-col border-b border-(--ink-color)${i % 2 === 0 ? " border-r border-(--ink-color)" : ""}`}
            >
              <span style={labelStyle}>{item.label}</span>
              <span style={valueStyle}>{item.value}</span>
            </div>
          ))}
        </div>

        {/* Ratings */}
        <div className="border-b border-(--ink-color)" style={{ padding: "16px 12px" }}>
          {[
            { label: "Design Systems", filled: 5 },
            { label: "Frontend Arch", filled: 4 },
            { label: "3D Motion", filled: 3 },
          ].map((item, i) => (
            <div key={item.label} className="flex justify-between items-center" style={{ marginBottom: i < 2 ? 8 : 0 }}>
              <span style={labelStyle}>{item.label}</span>
              <Dots filled={item.filled} total={5} />
            </div>
          ))}
        </div>

        {/* CTA */}
        <div
          className="flex items-center justify-center"
          style={{ padding: "16px", backgroundColor: "var(--ink-color)", borderTop: "1px solid var(--ink-color)" }}
        >
          <span
            style={{ fontFamily: "var(--mono-font)", fontSize: 11, letterSpacing: 2, textTransform: "uppercase", color: "var(--bg-color)", fontWeight: 400 }}
          >
            Coming Soon
          </span>
        </div>
      </div>

      {/* ── Debris Card 1 — Project Apex ── */}
      <div
        ref={card1}
        className={cardBase}
        style={{ top: "15%", left: "10%", width: 240, transform: "rotate(-3deg)", zIndex: 10, ...cardBg }}
      >
        <div className="grid border-b border-(--ink-color)" style={{ gridTemplateColumns: "60px 1fr" }}>
          <div
            className="flex items-center justify-center border-r border-(--ink-color) py-4 relative"
            style={{ fontFamily: "var(--font-main)", fontSize: 24, fontStyle: "italic", fontWeight: 400, letterSpacing: "-1px" }}
          >
            Pr
            <sup style={{ fontFamily: "var(--mono-font)", fontSize: 9, position: "absolute", top: 12, right: 8, fontWeight: 400, opacity: 0.8 }}>01</sup>
          </div>
          <div className="p-3 flex flex-col justify-center">
            <span style={titleLabelStyle}>Archive</span>
            <span style={titleMainStyle}>Project: Apex</span>
          </div>
        </div>
        <div className="flex items-center justify-center border-b border-(--ink-color) overflow-hidden" style={{ height: 80 }}>
          <div
            style={{
              width: 80, height: 80, borderRadius: "50%",
              background: "radial-gradient(circle, var(--ink-color) 10%, transparent 10%)",
              backgroundSize: "16px 16px", opacity: 0.6, filter: "blur(0.5px)",
            }}
          />
        </div>
        <div className="p-3 flex flex-col border-b border-(--ink-color)">
          <span style={labelStyle}>Role</span>
          <span style={valueStyle}>Lead Designer</span>
        </div>
        <div className="p-3 flex justify-between items-center" style={footerBg}>
          <span style={footerDateStyle}>2022</span>
          <span style={footerWeightStyle}>Case Study</span>
        </div>
      </div>

      {/* ── Debris Card 2 — TypeScript ── */}
      <div
        ref={card2}
        className={cardBase}
        style={{ bottom: "10%", right: "15%", width: 220, transform: "rotate(12deg)", zIndex: 10, ...cardBg }}
      >
        <div className="grid border-b border-(--ink-color)" style={{ gridTemplateColumns: "50px 1fr" }}>
          <div
            className="flex items-center justify-center border-r border-(--ink-color) py-4 relative"
            style={{ fontFamily: "var(--font-main)", fontSize: 24, fontStyle: "italic", fontWeight: 400, letterSpacing: "-1px" }}
          >
            Ts
            <sup style={{ fontFamily: "var(--mono-font)", fontSize: 9, position: "absolute", top: 12, right: 8, fontWeight: 400, opacity: 0.8 }}>JS</sup>
          </div>
          <div className="p-3 flex flex-col justify-center">
            <span style={titleLabelStyle}>Language</span>
            <span style={titleMainStyle}>TypeScript</span>
          </div>
        </div>
        <div className="border-b border-(--ink-color)" style={{ padding: "16px 12px" }}>
          <div className="flex justify-between items-center">
            <span style={labelStyle}>Proficiency</span>
            <Dots filled={4} total={4} />
          </div>
        </div>
        <div className="p-3 flex justify-between items-center" style={footerBg}>
          <span style={footerDateStyle}>LIB</span>
          <span style={footerWeightStyle}>v4.9</span>
        </div>
      </div>

      {/* ── Debris Card 3 — Socials ── */}
      <div
        ref={card3}
        className={cardBase}
        style={{ top: "20%", right: "8%", width: 200, transform: "rotate(5deg)", zIndex: 10, ...cardBg }}
      >
        <div className="grid border-b border-(--ink-color)" style={{ gridTemplateColumns: "50px 1fr" }}>
          <div
            className="flex items-center justify-center border-r border-(--ink-color) py-4"
            style={{ fontFamily: "var(--font-main)", fontSize: 24, fontStyle: "italic", fontWeight: 400, letterSpacing: "-1px" }}
          >
            @
          </div>
          <div className="p-3 flex flex-col justify-center">
            <span style={titleLabelStyle}>Network</span>
            <span style={titleMainStyle}>Socials</span>
          </div>
        </div>
        <div className="flex items-center justify-center border-b border-(--ink-color) overflow-hidden" style={{ height: 60 }}>
          <div
            style={{
              width: 40, height: 40, borderRadius: "50%", opacity: 0.5,
              background: "repeating-linear-gradient(45deg, var(--ink-color), var(--ink-color) 1px, transparent 1px, transparent 8px)",
            }}
          />
        </div>
        <div className="p-3 flex flex-col border-b border-(--ink-color)">
          <span style={labelStyle}>Twitter / X</span>
          <span style={valueStyle}>@username</span>
        </div>
      </div>

      {/* ── Debris Card 4 — Figma ── */}
      <div
        ref={card4}
        className={cardBase}
        style={{ bottom: "15%", left: "5%", width: 180, transform: "rotate(-3deg)", zIndex: 10, ...cardBg }}
      >
        <div className="grid border-b border-(--ink-color)" style={{ gridTemplateColumns: "40px 1fr" }}>
          <div
            className="flex items-center justify-center border-r border-(--ink-color) py-4"
            style={{ fontFamily: "var(--font-main)", fontSize: 20, fontStyle: "italic", fontWeight: 400 }}
          >
            Ui
          </div>
          <div className="p-3 flex flex-col justify-center">
            <span style={titleLabelStyle}>Process</span>
            <span style={titleMainStyle}>Figma</span>
          </div>
        </div>
        <div className="p-3 flex flex-col border-b border-(--ink-color)">
          <span style={labelStyle}>Components</span>
          <span style={valueStyle}>1,402</span>
        </div>
      </div>
    </div>
  );
}
