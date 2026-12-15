import { AbsoluteFill } from "remotion";
import { Rise, Stage, mist, teal } from "../look";

const Mark = () => (
  <svg viewBox="0 0 24 24" width={132} height={132} aria-hidden="true">
    <path
      d="M6.5 2.5h7.2L19 7.8v11.7a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"
      fill="#fafafa"
    />
    <path d="M13.7 2.5V6a1.8 1.8 0 0 0 1.8 1.8H19" fill="#0a0a0a" />
    <circle cx="9" cy="8.6" r="1.75" fill="#0a0a0a" />
    <rect x="7.25" y="12.4" width="9" height="2.8" rx="1.4" fill={teal} />
    <rect x="7.25" y="17" width="5.5" height="1.4" rx="0.7" fill="#0a0a0a" />
  </svg>
);

export const Closing = () => (
  <Stage>
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      }}
    >
      <Rise at={16} style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <Mark />
        <span
          style={{ fontSize: 120, fontWeight: 600, letterSpacing: "-0.04em" }}
        >
          tedcraft<span style={{ color: teal }}>cv</span>
        </span>
      </Rise>
      <Rise at={30}>
        <p style={{ margin: "40px 0 0", fontSize: 58 }}>
          Write your CV for free.
        </p>
      </Rise>
      <Rise at={44}>
        <p style={{ margin: "18px 0 0", fontSize: 40, color: mist }}>
          Created by ted.code
        </p>
      </Rise>
    </AbsoluteFill>
  </Stage>
);
