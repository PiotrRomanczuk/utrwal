import type { ReactNode, Ref } from "react";
import { buttonClass } from "@/components/ui/button";

type Props = {
  canCheck: boolean;
  onSkip: () => void;
  /** Without it "Sprawdź" submits the surrounding form. */
  onCheck?: () => void;
  /** Extra actions shown first, e.g. "Cofnij literę". */
  children?: ReactNode;
  className?: string;
  /** Lets a game move focus to "Sprawdź" once the answer is complete. */
  checkRef?: Ref<HTMLButtonElement>;
};

/** "Nie wiem" next to "Sprawdź": the student can give up without typing anything. */
export function AnswerActions({ canCheck, onSkip, onCheck, children, className = "", checkRef }: Props) {
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      {children}
      <button type="button" onClick={onSkip} className={buttonClass("secondary", "student")}>
        Nie wiem
      </button>
      <button
        ref={checkRef}
        type={onCheck ? "button" : "submit"}
        onClick={onCheck}
        disabled={!canCheck}
        className={buttonClass("primary", "student", "flex-1 text-[1.0625rem]")}
      >
        Sprawdź
      </button>
    </div>
  );
}
