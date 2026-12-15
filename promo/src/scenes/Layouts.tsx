import type React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Rise, Stage, mist, out, silver } from "../look";

const LAYOUTS = [
  "margin",
  "banner",
  "ledger",
  "register",
  "timeline",
  "compact",
];
const W = 300;

const Fanned: React.FC<{ layout: string; i: number }> = ({ layout, i }) => {
  const frame = useCurrentFrame();
  const spot = i - (LAYOUTS.length - 1) / 2;
  const at = 22 + i * 4;
  const t = {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: out,
  } as const;
  return (
    <Img
      src={staticFile(`templates/${layout}.webp`)}
      style={{
        position: "absolute",
        left: 960 - W / 2 + spot * 270,
        top: 470 + Math.abs(spot) ** 2 * 22,
        width: W,
        borderRadius: 4,
        boxShadow: "0 30px 60px rgba(0,0,0,0.55)",
        transformOrigin: "50% 120%",
        rotate: interpolate(
          frame,
          [at, at + 40],
          ["0deg", `${spot * 5}deg`],
          t,
        ),
        translate: interpolate(
          frame,
          [at, at + 40, 150],
          [`${-spot * 270}px 420px`, "0px 0px", "0px -14px"],
          t,
        ),
        opacity: interpolate(frame, [at, at + 12], [0, 1], t),
      }}
    />
  );
};

export const Layouts = () => (
  <Stage>
    <Rise
      at={16}
      style={{
        position: "absolute",
        top: 90,
        width: "100%",
        textAlign: "center",
      }}
    >
      <h2 style={{ ...silver, margin: 0, fontWeight: 400, fontSize: 132 }}>
        Made for any job
      </h2>
      <p style={{ margin: "26px 0 0", fontSize: 50, color: mist }}>
        Nurse, welder, teacher or chef. Start from a finished example.
      </p>
    </Rise>
    {LAYOUTS.map((layout, i) => (
      <Fanned key={layout} layout={layout} i={i} />
    ))}
  </Stage>
);
