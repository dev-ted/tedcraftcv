import type React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Rise, Stage, ink, out, silver } from "../look";

// The press as on the site: 14 units wide, the page 7.4, going in 0.8 below the lid.
const U = 1600 / 14;
const PAGE = 7.4 * U;
const PRESS_TOP = 700;
const SLOT = PRESS_TOP + 0.8 * U;
const REST = 300;

const JOBS = [
  { job: "Pastry chef", layout: "ledger", at: 20 },
  { job: "Electrician", layout: "banner", at: 72 },
  { job: "Teacher", layout: "register", at: 124 },
] as const;

const Sheet: React.FC<{ layout: string; at: number }> = ({ layout, at }) => {
  const frame = useCurrentFrame();
  return (
    <Img
      src={staticFile(`templates/${layout}.webp`)}
      style={{
        position: "absolute",
        left: (1920 - PAGE) / 2,
        top: REST,
        width: PAGE,
        borderRadius: "4px 4px 0 0",
        translate: interpolate(frame, [at, at + 45], ["0px 900px", "0px 0px"], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: out,
        }),
      }}
    />
  );
};

const Keys = () => {
  const frame = useCurrentFrame();
  const current = [...JOBS].reverse().find((j) => frame >= j.at) ?? JOBS[0];
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: PRESS_TOP + 1.93 * U,
        translate: "-50% -50%",
        display: "flex",
        gap: 6,
        padding: 8,
        borderRadius: 999,
        background: "rgba(10,10,10,0.8)",
        border: "1px solid rgba(255,255,255,0.1)",
        fontSize: 34,
        fontWeight: 500,
      }}
    >
      {JOBS.map(({ job }) => (
        <span
          key={job}
          style={{
            padding: "14px 34px",
            borderRadius: 999,
            color: job === current.job ? ink : "#a3a3a3",
            background: job === current.job ? "#fafafa" : "transparent",
          }}
        >
          {job}
        </span>
      ))}
    </div>
  );
};

export const Press = () => (
  <Stage>
    <Rise
      at={16}
      style={{
        position: "absolute",
        top: 70,
        width: "100%",
        textAlign: "center",
      }}
    >
      <h2 style={{ ...silver, margin: 0, fontWeight: 400, fontSize: 120 }}>
        Pick a layout
      </h2>
    </Rise>
    {/* Only what has come out of the slot shows. */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        bottom: 1080 - SLOT,
        overflow: "hidden",
      }}
    >
      {JOBS.map(({ layout, at }) => (
        <Sheet key={layout} layout={layout} at={at} />
      ))}
      <div
        style={{
          position: "absolute",
          left: (1920 - PAGE) / 2,
          width: PAGE,
          bottom: 0,
          height: 0.9 * U,
          background: "linear-gradient(transparent, rgba(0,0,0,0.3))",
        }}
      />
    </div>
    <Img
      src={staticFile("press-dark.webp")}
      style={{ position: "absolute", left: 160, top: PRESS_TOP, width: 1600 }}
    />
    <AbsoluteFill
      style={{
        top: PRESS_TOP + 0.62 * 480,
        background: `linear-gradient(transparent, ${ink} 82%)`,
      }}
    />
    <Keys />
  </Stage>
);
