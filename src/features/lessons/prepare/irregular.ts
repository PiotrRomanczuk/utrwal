/** Irregular forms → lemma, copied from scripts/cefr-vocab-check.py (IRREGULAR). Keep both in sync. */
const PAIRS =
  "went:go gone:go said:say found:find felt:feel won:win ran:run swam:swim grew:grow took:take taken:take made:make " +
  "came:come saw:see seen:see got:get gave:give given:give knew:know known:know thought:think told:tell left:leave " +
  "met:meet kept:keep began:begin begun:begin wrote:write written:write spoke:speak spoken:speak broke:break broken:break " +
  "bought:buy brought:bring built:build caught:catch chose:choose did:do done:do drank:drink drove:drive ate:eat eaten:eat " +
  "fell:fall flew:fly forgot:forget heard:hear held:hold hid:hide lost:lose paid:pay put:put read:read rode:ride sang:sing " +
  "sat:sit slept:sleep sold:sell sent:send spent:spend stood:stand taught:teach threw:throw understood:understand wore:wear woke:wake " +
  "was:be were:be been:be had:have has:have is:be are:be am:be could:can would:will children:child people:person " +
  "forgotten:forget gotten:get hidden:hide ridden:ride driven:drive fallen:fall flown:fly grown:grow shown:show thrown:throw worn:wear " +
  "woken:wake stolen:steal stole:steal sung:sing swum:swim drunk:drink rung:ring rang:ring sunk:sink sank:sink beaten:beat bitten:bite " +
  "bit:bite chosen:choose frozen:freeze froze:freeze men:man women:woman feet:foot teeth:tooth mice:mouse better:good " +
  "best:good worse:bad worst:bad more:many most:many less:little";

export const IRREGULAR: ReadonlyMap<string, string> = new Map(
  PAIRS.split(" ").map((pair) => pair.split(":") as [string, string]),
);
