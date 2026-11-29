# Note for the integrator: promoting FormSheet into StaffKit

`FormSheet` in `bits.tsx` is a local bottom sheet because StaffKit has no form sheet (only the confirm/ask sheet via `useStaffAsk`).

Contract: `<FormSheet open title onClose>{children}</FormSheet>`.
- RN `Modal` (transparent, `animationType="slide"`), `KeyboardAvoidingView` (padding on iOS), dimmed backdrop that closes on press, white rounded top sheet with a grab handle, bold title, and a `ScrollView` body (`keyboardShouldPersistTaps="handled"`, gap 12).
- No native packages. Styles are in `st` at the bottom of `bits.tsx`.

To promote: move the component and its `st.fill/backdrop/sheet/grab` styles into `src/components/staff/StaffKit.tsx` as `StaffFormSheet`, then replace the import in `Timetable.tsx`, `GenerateSheet.tsx`, `Subs.tsx` and `Settings.tsx`. `bits.tsx` can then re-export it. No behavior change.
