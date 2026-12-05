# Save v3 notes (tc/rollover.js)

## A missing server row cannot be restored from the client yet
Save v3 never recreates a missing row and never says it restored one. With a confirmed local base and no server row, the device goes SERVER-BEHIND (kind `missing`), keeps the local career, blocks cloud writes and shows the notice. "Keep my local career" backs the career up and says the cloud copy needs a restore.

Why: `tops_init4` only accepts a fresh seed (born4.from archive, none or guest, no history, no titles, level 0; see `tops_s4_seed_ok`). A played career is refused as "not a fresh career". `tops_save4_put` needs an existing row (it answers "no save").

Later work, not tonight: a security definer RPC (for example `tops_restore4(p_data, p_owner)`) that inserts a row for `auth.uid()` only when none exists, runs `tops_s4_save_ok`, sets sv to 1 and returns the row. It needs its own migration, tests against Postgres and a review. Until it exists the career stays on the phone and in the behind backups.

## What the legacy equal-sv check can and cannot detect
A device with no conf record (it upgraded, or the record could not be stored) has no stored proof of what the server held at its base. It compares only: career.bank, matches, circuit.level, circuit.week and the number of circuit.history entries. Load-time migrations add fields to a clean save without marking it unsent and mirror the bank into the Circuit, so a full compare would flag healthy devices.

It detects: a server row at the same sv with a different bank, match count, level, week or number of events (a restore that reused the sv, a different career).
It cannot detect: a server row at the same sv that differs only in anything else (kit, perks, name, look, cards, items, timestamps, a history entry swapped for another one). It also cannot compare when the device has unsent progress; then the server's row is stored in the backups before the save goes up.

Once a device has pushed or adopted once under v3, the conf record holds a hash of the full data and the weak compare is never used.

## Rules the clean-device exception follows
A device that was behind follows a higher server sv only when nothing is unsent here, its own copy is stored first (a failed backup stops it) and the sign-in generation is unchanged. Unsent progress never takes this path: it stays behind as `unverified`.
