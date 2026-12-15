import { loadFont } from "@remotion/fonts";
import type React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

await Promise.all([
  loadFont({
    family: "Marcellus",
    url: staticFile("fonts/marcellus-latin-400-normal.woff2"),
  }),
  loadFont({
    family: "Instrument Sans",
    url: staticFile("fonts/instrument-sans-latin-wght-normal.woff2"),
    weight: "400 700",
  }),
]);

export const ink = "#0a0a0a";
export const mist = "#a3a3a3";
export const teal = "#2dd4bf";
export const display = "Marcellus, Georgia, serif";
export const sans = "'Instrument Sans', system-ui, sans-serif";
export const out = Easing.bezier(0.23, 1, 0.32, 1);

/** Headline lettering that catches the light along its top, as on the site. */
export const silver: React.CSSProperties = {
  fontFamily: display,
  letterSpacing: "-0.04em",
  lineHeight: 1.04,
  color: "transparent",
  backgroundImage: "linear-gradient(#fff 30%, #9a9a9a 90%)",
  backgroundClip: "text",
  WebkitBackgroundClip: "text",
  paddingBottom: "0.2em",
  marginBottom: "-0.2em",
};

/** The studio dark behind every scene, lit from above. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <AbsoluteFill
    style={{
      backgroundColor: ink,
      backgroundImage:
        "radial-gradient(60% 55% at 50% 38%, rgba(255,255,255,0.09), transparent)",
      fontFamily: sans,
      color: "#fafafa",
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Comes up into place out of a soft blur, `at` frames into its scene. */
export const Rise: React.FC<{
  at?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ at = 0, children, style }) => {
  const frame = useCurrentFrame();
  const t = {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: out,
  } as const;
  return (
    <div
      style={{
        ...style,
        opacity: interpolate(frame, [at, at + 18], [0, 1], t),
        translate: interpolate(
          frame,
          [at, at + 26],
          ["0px 40px", "0px 0px"],
          t,
        ),
        filter: `blur(${interpolate(frame, [at, at + 22], [14, 0], t)}px)`,
      }}
    >
      {children}
    </div>
  );
};
