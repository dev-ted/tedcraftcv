import { AbsoluteFill } from "remotion";
import { Rise, Stage, mist, silver } from "../look";

export const Private = () => (
  <Stage>
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
      }}
    >
      <div style={{ ...silver, fontSize: 150 }}>
        <Rise at={14}>No account.</Rise>
        <Rise at={26}>No sign-in.</Rise>
        <Rise at={38}>Nothing uploaded.</Rise>
      </div>
      <Rise at={54}>
        <p style={{ margin: "56px 0 0", fontSize: 54, color: mist }}>
          Your CV stays on your phone or computer.
        </p>
      </Rise>
    </AbsoluteFill>
  </Stage>
);
