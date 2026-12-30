import { SelectField } from "@/components/ui/select-field";
import { SKILLS, TEACHING_LEVELS, TRACKS, type SkillLevel, type Track } from "./levels";

const levelOptions = [{ value: "", label: "—" }, ...TEACHING_LEVELS.map((level) => ({ value: level, label: level }))];
const trackOptions = TRACKS.map((track) => ({ value: track.id, label: track.target ? `${track.label} (${track.target})` : track.label }));

/** Track select plus one level select per skill; field names `track` and `level_<skill>`. */
export function LevelFields({ track, levels }: { track: Track; levels: readonly SkillLevel[] }) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-md border border-line px-4 pb-4 pt-2">
      <legend className="px-1 text-[0.8125rem] font-semibold">Poziom i ścieżka</legend>
      <div className="max-w-sm">
        <SelectField id="set-track" name="track" label="Ścieżka (cel)" options={trackOptions} defaultValue={track} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {SKILLS.map((skill) => (
          <SelectField
            key={skill.id}
            id={`set-level-${skill.id}`}
            name={`level_${skill.id}`}
            label={skill.label}
            options={levelOptions}
            defaultValue={levels.find((entry) => entry.skill === skill.id)?.level ?? ""}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** One starting level for every skill when a student is added. */
export function StartLevelField() {
  return <SelectField id="startLevel" name="startLevel" label="Poziom startowy" options={levelOptions} defaultValue="" />;
}
