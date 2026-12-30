import "./index.css";
import { Composition } from "remotion";
import samples from "../content/samples.json";
import { withEndCard, withEndCardFrames } from "./end-card";
import { fontsReady } from "./fonts";
import { FPS, HEIGHT, WIDTH } from "./motion";
import { COUNTDOWN_SECONDS, Countdown, type CountdownProps } from "./templates/Countdown";
import { Quiz, QUIZ_SECONDS, type QuizProps } from "./templates/Quiz";
import { THREE_WORDS_SECONDS, ThreeWords, type ThreeWordsProps } from "./templates/ThreeWords";
import { WORD_OF_DAY_SECONDS, WordOfDay, type WordProps } from "./templates/WordOfDay";
import { WRONG_RIGHT_SECONDS, WrongRight, type WrongRightProps } from "./templates/WrongRight";

void fontsReady;

// Every reel ends with the 1.5 s logo outro.
const WrongRightReel = withEndCard(WrongRight, WRONG_RIGHT_SECONDS);
const QuizReel = withEndCard(Quiz, QUIZ_SECONDS);
const WordOfDayReel = withEndCard(WordOfDay, WORD_OF_DAY_SECONDS);
const ThreeWordsReel = withEndCard(ThreeWords, THREE_WORDS_SECONDS);
const CountdownReel = withEndCard(Countdown, COUNTDOWN_SECONDS);

const [firstPair] = samples.wrongRight;
const [firstQuiz] = samples.quiz;
const [firstWord] = samples.word;
const [firstThree] = samples.threeWords;
const [firstCountdown] = samples.countdown;

export function RemotionRoot() {
  return (
    <>
      <Composition
        id="WrongRight"
        component={WrongRightReel}
        durationInFrames={withEndCardFrames(WRONG_RIGHT_SECONDS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...firstPair, theme: "light" } satisfies WrongRightProps}
      />
      <Composition
        id="Quiz"
        component={QuizReel}
        durationInFrames={withEndCardFrames(QUIZ_SECONDS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...firstQuiz, options: firstQuiz.options as QuizProps["options"], correct: firstQuiz.correct as QuizProps["correct"], theme: "light" } satisfies QuizProps}
      />
      <Composition
        id="WordOfDay"
        component={WordOfDayReel}
        durationInFrames={withEndCardFrames(WORD_OF_DAY_SECONDS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...firstWord, theme: "light" } satisfies WordProps}
      />
      <Composition
        id="ThreeWords"
        component={ThreeWordsReel}
        durationInFrames={withEndCardFrames(THREE_WORDS_SECONDS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...firstThree, words: firstThree.words as ThreeWordsProps["words"], theme: "light" } satisfies ThreeWordsProps}
      />
      <Composition
        id="Countdown"
        component={CountdownReel}
        durationInFrames={withEndCardFrames(COUNTDOWN_SECONDS)}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ ...firstCountdown, theme: "light" } satisfies CountdownProps}
      />
    </>
  );
}
