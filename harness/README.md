# Render and pixel-diff harness (dev only, never ships)

1. Apply the harness patch: `git apply harness/harness-mods.patch` (touches index.js, metro.config.js, FadeIn.tsx). NEVER commit those three files. Undo with `git checkout index.js metro.config.js src/components/FadeIn.tsx`.
2. Build the web export: `bash harness/rebuild.sh` (uses EXPO_PUBLIC_HARNESS=1 and EXPO_PUBLIC_MOBILE_ID_LOGIN=1; add `--clear` to expo export if an env change is ignored). Output goes to /tmp/webout.
3. Screenshot a case: `H=1000 bash harness/shot.sh /tmp/s-NAME.png "#case-name"` (width 390, H = height). Cases and mock data (MOCKS rpc table, TBL REST table) live in src/harness/Preview.tsx. Add your screen as a new `if (name === "...")` case and feed it the mockup's exact sample data.
4. Side-by-side image (mine left, mockup right): `python3 harness/cmp.py /tmp/s-NAME.png /tmp/mk/MOCKUP.png /tmp/c-NAME.png`, then view it.
5. Score: `python3 harness/diff.py s-NAME PREFIX` style pairs (edit PAIRS in diff.py): percent of pixels differing by more than 40/255 after scaling to 390 wide and trying mockup top crops of 30-90 px. Lower is better.
