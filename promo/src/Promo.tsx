import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { Audio } from "@remotion/media";
import { staticFile, useVideoConfig } from "remotion";
import { Closing } from "./scenes/Closing";
import { Download } from "./scenes/Download";
import { Layouts } from "./scenes/Layouts";
import { Opening } from "./scenes/Opening";
import { Press } from "./scenes/Press";
import { Private } from "./scenes/Private";
import { Write } from "./scenes/Write";

export const Promo = () => {
  const { fps } = useVideoConfig();
  const cut = (
    <TransitionSeries.Transition
      presentation={fade()}
      timing={linearTiming({ durationInFrames: 0.5 * fps })}
    />
  );
  return (
    <>
      <Audio name="Music" src={staticFile("music.wav")} />
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Opening" durationInFrames={3.3 * fps}>
          <Opening />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Press" durationInFrames={6.6 * fps}>
          <Press />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Layouts" durationInFrames={5 * fps}>
          <Layouts />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Write" durationInFrames={5.6 * fps}>
          <Write />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Private" durationInFrames={5.3 * fps}>
          <Private />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Download" durationInFrames={4 * fps}>
          <Download />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Closing" durationInFrames={4.4 * fps}>
          <Closing />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </>
  );
};
