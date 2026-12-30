import { allRules, type ColumnAction, type TableRule } from "./rules";

const TOKEN_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** Names of the students in this run: old (real) and new (pseudonym). Temp tables vanish with the transaction. */
const PRELUDE = `-- Refuse a database whose ctype does not treat Polish letters as word characters: \\m would not stand before "Ł"
-- and "z Gosią" would be left half-scrubbed, and the final check (same scrub) would not see it.
do $c$ begin
  if not ('Łucja Żółć' ~ '^\\w+ \\w+$') then
    raise exception 'anonymize: database ctype % does not treat Polish letters as word characters; re-run initdb with --locale=pl_PL.UTF-8',
      (select datctype from pg_database where datname = current_database());
  end if;
end $c$;

-- Real first names live only in this temp table, and only until COMMIT.
-- Regex for one first name: the word, its stems (Gosia → Gosi without the final vowel, Marek → Mark without the
-- movable "e") and the Polish case endings (Gosią, Gosiu, Markiem, Markowi). A base shorter than 3 characters
-- is matched as a whole word only, so a short name does not eat ordinary words.
create function pg_temp.name_pattern(old text) returns text language plpgsql as $f$
declare
  bases text[];
  stem1 text := regexp_replace(old, '[aeiouyąę]$', '', 'i');
  stem2 text := regexp_replace(old, 'e([^aeiouyąę])$', '\\1', 'i');
begin
  select array_agg(distinct regexp_replace(b, '([\\\\.^$*+?(){}|\\[\\]-])', '\\\\\\1', 'g')) into bases
    from unnest(array[old, stem1, stem2]) as b where length(b) >= 3;
  if bases is null then
    return '\\m' || regexp_replace(old, '([\\\\.^$*+?(){}|\\[\\]-])', '\\\\\\1', 'g') || '\\M';
  end if;
  return '\\m(?:' || array_to_string(bases, '|') || ')(?:owi|iem|ie|em|ów|om|a|i|y|ę|ą|o|u|e)?\\M';
end $f$;

create temp table _names on commit drop as
  select id, first_name as old, 'Uczeń ' || row_number() over (order by created_at, id) as new,
         pg_temp.name_pattern(first_name) as pat
    from students;
create temp table _old_tokens on commit drop as select id, access_token from students;

-- Replaces a student's first name (whole word or inflected form, any case) with the pseudonym; already pseudonymised rows are skipped.
create function pg_temp.scrub(t text) returns text language plpgsql as $f$
declare r record;
begin
  if t is null then return null; end if;
  for r in select pat, new from _names where old <> new and length(old) >= 2 loop
    t := regexp_replace(t, r.pat, r.new, 'gi');
  end loop;
  return t;
end $f$;
create function pg_temp.scrub_array(a text[]) returns text[] language sql as
  $f$ select case when a is null then null else array(select pg_temp.scrub(x) from unnest(a) with ordinality as u(x, n) order by n) end $f$;
`;

const EXPRESSIONS: Record<Exclude<ColumnAction, "keep">, (column: string) => string> = {
  pseudonym: () => "n.new",
  token: () =>
    `(select string_agg(substr('${TOKEN_ALPHABET}', 1 + floor(random() * 64)::int, 1), '') from generate_series(1, 24) where t.id = t.id)`,
  null: () => "null",
  empty: () => "''",
  false: () => "false",
  emptyJson: () => "'{}'::jsonb",
  scrub: (column) => `pg_temp.scrub(t."${column}")`,
  scrubArray: (column) => `pg_temp.scrub_array(t."${column}")`,
};

function updateFor(table: string, columns: Record<string, ColumnAction>): string | null {
  const changed = Object.entries(columns).filter(([, action]) => action !== "keep");
  if (changed.length === 0) return null;
  const sets = changed.map(([column, action]) => `  "${column}" = ${EXPRESSIONS[action as Exclude<ColumnAction, "keep">](column)}`);
  const needsNames = changed.some(([, action]) => action === "pseudonym");
  return `update "${table}" as t set\n${sets.join(",\n")}${needsNames ? "\n  from _names n where n.id = t.id" : ""};`;
}

/** Fails the run when the database has a column the rules do not list (prod can be ahead of this repo). */
function knownColumnsCheck(rules: Record<string, TableRule>): string {
  const quote = (names: string[]) => names.map((name) => `'${name}'`).join(", ");
  const known = Object.entries(rules).flatMap(([table, rule]) =>
    rule === "delete" ? [] : Object.keys(rule).map((column) => `${table}.${column}`),
  );
  const deleted = Object.entries(rules).filter(([, rule]) => rule === "delete").map(([table]) => table);
  const tables = Object.keys(rules);
  return `do $$
declare unknown text;
begin
  select string_agg(table_name || '.' || column_name, ', ' order by table_name, column_name) into unknown
    from information_schema.columns
   where table_schema = 'public'
     and (table_name <> all (array[${quote(tables.sort())}])
          or (table_name <> all (array[${quote(deleted.sort())}]) and table_name || '.' || column_name <> all (array[${quote(known.sort())}])));
  if unknown is not null then
    raise exception 'anonymize: columns without a rule (add them to src/db/anonymize/rules.ts): %', unknown;
  end if;
end $$;`;
}

export function buildAnonymizeSql(verifySql: string): string {
  const rules = allRules();
  const statements: string[] = [];
  for (const [table, rule] of Object.entries(rules)) {
    if (rule === "delete") statements.push(`delete from "${table}";`);
    else {
      const update = updateFor(table, rule);
      if (update) statements.push(update);
    }
  }
  return [
    "-- GENERATED by `npm run -s anonymize:sql > ops/local/anonymize.sql` from src/db/anonymize/rules.ts + ops/local/anonymize-verify.sql.",
    "-- Do not edit. Run: psql -v ON_ERROR_STOP=1 -f ops/local/anonymize.sql (one transaction; any error or failed check rolls everything back).",
    "begin;",
    PRELUDE,
    knownColumnsCheck(rules),
    "",
    ...statements,
    "",
    verifySql.trim(),
    "commit;",
    "",
  ].join("\n");
}
