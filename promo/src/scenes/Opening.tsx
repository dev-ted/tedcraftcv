import { AbsoluteFill } from "remotion";
import { Rise, Stage, silver } from "../look";

export const Opening = () => (
  <Stage>
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <h1
        style={{
          ...silver,
          margin: 0,
          fontWeight: 400,
          fontSize: 168,
          textAlign: "center",
        }}
      >
        <Rise at={6}>Your working life,</Rise>
        <Rise at={22}>on one good page</Rise>
      </h1>
    </AbsoluteFill>
  </Stage>
);
