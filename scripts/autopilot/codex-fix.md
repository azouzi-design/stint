# Your task: fix a failure at its root cause

A check on this branch found a problem (the details are at the end of this prompt). Fix the cause, not the symptom.

1. Read the report or log named below, and only the files it points at. Reproduce the failure with the smallest targeted command first.
2. Find the root cause. Make the smallest change that fixes it. No new features and no refactors beyond the fix.
3. **Never weaken, skip or delete a test, a lint rule or a type to make something pass.** If a test is wrong, fix the test and say why in your report.
4. Re-run the targeted check that failed. If it was `npm run lint && npm run build && npm test`, you may run those three once at the end, because that is the failure itself.
5. If the fix needs a decision no spec records (a behavior, a data rule, a source for a value), stop with `NEEDS_ARCHITECT` and name it.
6. Report briefly: the root cause, the fix, the files changed. Then the closing `COMMIT:` and status lines from the rules.
