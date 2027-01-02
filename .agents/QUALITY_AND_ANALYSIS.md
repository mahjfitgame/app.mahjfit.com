# Mahjfit AI Agent Quality & Pre-Change Analysis Reference

Mandatory checklist to review before proposing or applying any code change:

1]

Do properd code analyses & properly & clearly understand
Whatever you suggest next must check the all dependent code and how it behave after this upgratation.
Do not suggest code that solve one thing and broke another dependent feature functionality and flow.
Need robust non breaking code upgratation.
Think surrounding before suggest any code so all dependent code and feature functionality and flow must be intact after the changes.
And if you have any doubt about the changes, then first explain me and ask before making any changes.
Do not change in the code first do proper analyses and give the next best upgratation.

2. **Follow Code Structure & Standards**
   - Keep syntax simple and readable so a 6-month developer can understand and maintain it.
   - Reuse existing module patterns, services, `const.ts`, and i18n keys (never create duplicate files/helpers).
   - Use Tailwind CSS (`tw:` prefix) for styling; only touch module `style.scss` when Tailwind cannot express it.
   - Always preserve old code with `OLDCODE` comments and mark new code with `NEWCODE` comments (with date when requested).

3. **Verify Before Finishing**
   - Run `ngc -p tsconfig.app.json --noEmit` after edits and confirm exit code `0`.
   - Never guess or assume — verify every line, timing, and caller in the actual source files.
