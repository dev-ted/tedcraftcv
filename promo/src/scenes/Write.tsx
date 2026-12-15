import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Rise, Stage, out, silver } from "../look";

const Window = () => {
  const frame = useCurrentFrame();
  const t = {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: out,
  } as const;
  return (
    <div
      style={{
        position: "absolute",
        left: 210,
        top: 330,
        width: 1500,
        borderRadius: 22,
        overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 40px 120px rgba(0,0,0,0.6)",
        transformOrigin: "50% 0%",
        translate: interpolate(frame, [18, 58], ["0px 320px", "0px 0px"], t),
        scale: interpolate(frame, [18, 195], [0.96, 1.03], {
          ...t,
          easing: undefined,
        }),
        opacity: interpolate(frame, [18, 34], [0, 1], t),
      }}
    >
      <Img
        src={staticFile("shots/editor.png")}
        style={{ width: "100%", display: "block" }}
      />
    </div>
  );
};

export const Write = () => (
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
        Watch your page as you write
      </h2>
    </Rise>
    <Window />
  </Stage>
);
