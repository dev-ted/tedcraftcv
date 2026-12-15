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
  // In frames, so that each fade's middle lands on a bar of the 120 BPM music.
  return (
    <>
      <Audio name="Music" src={staticFile("music.wav")} />
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Opening" durationInFrames={127}>
          <Opening />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Press" durationInFrames={195}>
          <Press />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Layouts" durationInFrames={135}>
          <Layouts />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Write" durationInFrames={195}>
          <Write />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Private" durationInFrames={135}>
          <Private />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Download" durationInFrames={135}>
          <Download />
        </TransitionSeries.Sequence>
        {cut}
        <TransitionSeries.Sequence name="Closing" durationInFrames={158}>
          <Closing />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </>
  );
};
