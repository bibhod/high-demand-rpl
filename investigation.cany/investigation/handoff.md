# Handoff

Turn 5 done (plus two notes added mid-turn).
- GitHub: app/ is a git repo pushed to https://github.com/bibhod/high-demand-rpl (PUBLIC; it existed with only a default README). Commits: 3c6f988 (site) and ba1ce21 (dashes and alignment). To update later: commit in app/, then git push origin main.
- PUBLISHING-GUIDE has new sections "Download all the files" (Code > Download ZIP) and "Putting changes on GitHub later". Added .gitignore.
- Person's rule: never use the "–" dash, in site text or replies. The tool %TEMP%/rplgen/nodash.py swaps dashes for natural punctuation. Official qualification titles keep a plain hyphen (e.g. "Engineering - Mechanical Trade").
- Person reported misaligned text: the .ticks li flex layout broke around <strong>. ticks() now wraps the text in span.tick-text. A scan script (rplprev/scan.js, run through cdp.mjs) found no other flex/grid items with mixed inline text on any page.
- rebuild_check passes; the mechanics comparison can't be resolved.
