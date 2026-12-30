// Loaded after hydration by LazyMotion, so the flashcards page does not wait for the animation runtime.
// domMax rather than domAnimation: dragging the card needs the gesture features.
import { domMax } from "motion/react";

export default domMax;
