import type React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Rise, Stage, ink, out, silver } from "../look";

const t = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
  easing: out,
} as const;

const Page = () => {
  const frame = useCurrentFrame();
  return (
    <Img
      src={staticFile("templates/timeline.webp")}
      style={{
        position: "absolute",
        left: 960 - 290,
        top: 330,
        width: 580,
        borderRadius: 4,
        boxShadow: "0 40px 100px rgba(0,0,0,0.6)",
        translate: interpolate(frame, [16, 56], ["0px 260px", "0px 0px"], t),
        opacity: interpolate(frame, [16, 30], [0, 1], t),
      }}
    />
  );
};

const Chip: React.FC<{
  label: string;
  at: number;
  x: number;
  solid?: boolean;
}> = ({ label, at, x, solid }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 860,
        padding: "26px 54px",
        borderRadius: 999,
        fontSize: 46,
        fontWeight: 600,
        color: solid ? ink : "#fafafa",
        background: solid ? "#fafafa" : "rgba(23,23,23,0.92)",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
        opacity: interpolate(frame, [at, at + 10], [0, 1], t),
        scale: interpolate(frame, [at, at + 22], [0.85, 1], t),
      }}
    >
      {label}
    </div>
  );
};

export const Download = () => (
  <Stage>
    <Rise
      at={16}
      style={{
        position: "absolute",
        top: 80,
        width: "100%",
        textAlign: "center",
      }}
    >
      <h2 style={{ ...silver, margin: 0, fontWeight: 400, fontSize: 124 }}>
        Download a PDF or Word file
      </h2>
    </Rise>
    <Page />
    <Chip label="PDF" at={50} x={640} solid />
    <Chip label="Word" at={60} x={1040} />
  </Stage>
);
