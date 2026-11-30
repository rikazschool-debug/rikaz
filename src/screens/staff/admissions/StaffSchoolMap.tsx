/**
 * الخريطة المدرسية (للكادر الإداري).
 * مصدر الويب: src/components/school-map/school-map.tsx + model.ts.
 * مفاتيح الصلاحية (لكل فرع، من fm_caps): school_map.view (عرض) · create (إضافة مبنى/غرفة) · edit (تعديل المبنى والغرفة؛ يشمل الحذف).
 * عرض فقط: بلا إضافة/تعديل/حذف. الخادم هو الحكم (fm_save_*, fm_delete).
 */
import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Building2, Coffee, Briefcase, FlaskConical, Library, Package, School, SlidersHorizontal, Square, HeartPulse, Trophy, UserRound, Users, Home } from "../../../lib/icons";
import { SChips, SSearch, SSection, SSubPage } from "../../../components/student/SKit";
import { AppText, Notice, TextField } from "../../../components/ui";
import { DataState } from "../../../components/StudentKit";
import { StaffBtn as Button, StaffActions, StaffRow, useRunner, useStaffAsk, type StaffTone } from "../../../components/staff/StaffKit";
import { facilityPeopleByIds, fetchFmCaps, fmDelete, fmGet, fmSaveBuilding, fmSaveRoom, pickFacilityPeople, type Building, type MapData, type Person, type Room, type RoomCat } from "../../../api/staff-admissions";
import { useAuth } from "../../../hooks/useAuth";
import { useLoad } from "../../../hooks/useLoad";
import { fmVisible } from "./caps";
import { CheckRow, FormSheet, kitStyles, KV, ltr, PickField, StatTile } from "./kit";

import { t as tr } from "../../../i18n";
import { tp } from "../../../i18n/plural";
import { lazy } from "../../../i18n/wp12lazy";
import { usePal } from "../../../theme/wp12Pal";
const CATS: Record<RoomCat, string> = lazy(() => ({
  classroom: tr("wp12.ads.267"), lab: tr("wp12.ads.268"), workshop: tr("wp12.ads.269"), hall: tr("wp12.ads.270"), library: tr("wp12.ads.271"), office: tr("wp12.ads.272"), staff: tr("wp12.ads.273"), clinic: tr("wp12.ads.274"),
  prayer: tr("wp12.ads.275"), sports: tr("wp12.ads.276"), canteen: tr("wp12.ads.179"), storage: tr("wp12.ads.277"), restroom: tr("wp12.ads.278"), other: tr("wp12.ads.178"),
}));
const CAT_ORDER = Object.keys(CATS) as RoomCat[];
const ROOM_STATUS: Record<string, string> = lazy(() => ({ ready: tr("wp12.ads.279"), maintenance: tr("wp12.ads.280"), closed: tr("wp12.ads.281") }));
const STATUS_TONE: Record<string, StaffTone> = { ready: "mint", maintenance: "amber", closed: "danger" };
const ICON: Record<RoomCat, typeof School> = { classroom: School, lab: FlaskConical, workshop: SlidersHorizontal, hall: Users, library: Library, office: Briefcase, staff: Coffee, clinic: HeartPulse, prayer: Home, sports: Trophy, canteen: Coffee, storage: Package, restroom: Square, other: Square };
const PERSON_ROLE: Record<string, string> = lazy(() => ({ org_owner: tr("wp12.ads.282"), principal: tr("wp12.ads.283"), vice_principal: tr("wp12.ads.284"), dept_head: tr("wp12.ads.285"), supervisor: tr("wp12.ads.286"), student_affairs: tr("wp12.ads.287"), teacher: tr("wp12.ads.288"), student: tr("wp12.ads.289"), guardian: tr("wp12.ads.290"), counselor: tr("wp12.ads.291"), nurse: tr("wp12.ads.292"), security: tr("wp12.ads.293") }));
const rolesLabel = (rs: string[]) => rs.map((r) => PERSON_ROLE[r] ?? r).join(tr("wp12.adm.94"));
const ORD = lazy(() => ([tr("wp12.ads.294"), tr("wp12.ads.295"), tr("wp12.ads.296"), tr("wp12.ads.297"), tr("wp12.ads.298"), tr("wp12.ads.299"), tr("wp12.ads.300"), tr("wp12.ads.301"), tr("wp12.ads.302"), tr("wp12.ads.303"), tr("wp12.ads.304")]), true);
const floorLabel = (f: number) => (f < 0 ? tr("wp12.ads.305") : f === 0 ? tr("wp12.ads.306") : tr("wp12.ads.307", { p0: ORD[f] ?? f }));
const floorsOf = (b: Pick<Building, "floors" | "has_basement">) => { const out: number[] = []; for (let f = b.floors - 1; f >= 0; f--) out.push(f); if (b.has_basement) out.push(-1); return out; };

function mapStats(rooms: Room[]) {
  const by = new Map<RoomCat, { count: number; capacity: number }>();
  let capacity = 0, withCapacity = 0, noResp = 0, maintenance = 0, closed = 0;
  for (const r of rooms) {
    const c = by.get(r.category) ?? { count: 0, capacity: 0 };
    c.count++;
    if (r.capacity != null) { c.capacity += r.capacity; capacity += r.capacity; withCapacity++; }
    by.set(r.category, c);
    if (!r.resp_user && !r.resp_title) noResp++;
    if (r.status === "maintenance") maintenance++;
    if (r.status === "closed") closed++;
  }
  return { rooms: rooms.length, capacity, withCapacity, noResp, maintenance, closed, byCat: CAT_ORDER.filter((k) => by.has(k)).map((k) => ({ cat: k, ...by.get(k)! })) };
}
function filterRooms(rooms: Room[], q: string, cat: string, status: string): Room[] {
  const s = q.trim();
  return rooms.filter((r) => (!cat || r.category === cat) && (!status || r.status === status) && (!s || [r.name, r.code, r.resp_name, r.resp_title, r.equipment].some((v) => v?.includes(s))));
}
/** نفس فحوص fm_save_room في الويب كي يشرح النموذج المشكلة قبل الإرسال. */
function roomProblems(p: { name: string; floor: number; capacity: string; area: string; resp_user?: string; resp_title?: string; resp_notes?: string }, b: Pick<Building, "floors" | "has_basement"> | undefined): string[] {
  const out: string[] = [];
  if (!b) out.push(tr("wp12.ads.308"));
  if (!p.name.trim()) out.push(tr("wp12.ads.309"));
  if (b && (p.floor >= b.floors || (p.floor < 0 && !b.has_basement) || p.floor < -1)) out.push(tr("wp12.ads.310"));
  if (p.capacity && (!/^\d+$/.test(p.capacity) || Number(p.capacity) > 5000)) out.push(tr("wp12.ads.311"));
  if (p.area && !(Number(p.area) > 0)) out.push(tr("wp12.ads.312"));
  if (!p.resp_user && (p.resp_title?.trim() || p.resp_notes?.trim())) out.push(tr("wp12.ads.313"));
  return out;
}

export const StaffSchoolMap: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { P } = usePal();

  const { active } = useAuth();
  const org = active?.orgId ?? "";
  const caps = useLoad(() => fetchFmCaps(org), [org]);
  const visible = caps.data ? fmVisible(caps.data) : [];
  const [school, setSchool] = useState("");
  useEffect(() => {
    if (!visible.length || visible.some((s) => s.id === school)) return;
    setSchool(visible.find((s) => s.id === active?.schoolId)?.id ?? visible[0]!.id);
  }, [visible, school, active?.schoolId]);
  const cap = visible.find((s) => s.id === school);
  const body = !org ? <DataState empty emptyTitle={tr("wp12.ads.186")} />
    : caps.loading && !caps.data ? <DataState loading />
    : caps.error || !caps.data ? <DataState error onRetry={caps.reload} />
    : !visible.length ? <Notice tone="info" title={tr("wp12.ads.105")}>{tr("wp12.ads.104")}</Notice>
    : (
      <>
        <AppText color={P.muted} style={{ fontSize: 12, lineHeight: 18 }}>{tr("wp12.ads.314")}</AppText>
        {visible.length > 1 ? <PickField label={tr("wp12.ads.10")} value={school} onChange={setSchool} options={visible.map((s) => ({ value: s.id, label: s.name }))} /> : null}
        {cap ? <Board key={cap.id} org={org} school={cap.id} canCreate={cap.create} canEdit={cap.edit} /> : null}
      </>
    );
  return <SSubPage title={tr("wp12.ads.315")} subtitle={tr("wp12.ads.316")} onBack={onBack} refreshing={caps.loading} onRefresh={caps.reload}>{body}</SSubPage>;
};

const Board: React.FC<{ org: string; school: string; canCreate: boolean; canEdit: boolean }> = ({ org, school, canCreate, canEdit }) => {
  const { P } = usePal();

  const q = useLoad(() => fmGet(org, school), [org, school]);
  const [bid, setBid] = useState("");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<RoomCat | "">("");
  const [status, setStatus] = useState("");
  const [editB, setEditB] = useState<Partial<Building> | null>(null);
  const [editR, setEditR] = useState<Partial<Room> | null>(null);
  const [view, setView] = useState<Room | null>(null);
  const data: MapData | null = q.data;
  useEffect(() => { if (data && !data.buildings.some((b) => b.id === bid)) setBid(data.buildings[0]?.id ?? ""); }, [data, bid]);
  const building = data?.buildings.find((b) => b.id === bid);
  const inBuilding = useMemo(() => (data?.rooms ?? []).filter((r) => r.building_id === bid), [data, bid]);
  const shown = useMemo(() => filterRooms(inBuilding, search, cat, status), [inBuilding, search, cat, status]);
  const stats = useMemo(() => mapStats(data?.rooms ?? []), [data]);
  if (q.loading && !data) return <DataState loading />;
  if (q.error || !data) return <DataState error onRetry={q.reload} />;
  const bs = building ? mapStats(inBuilding) : null;
  return (
    <>
      <View style={kitStyles.grid}>
        <StatTile label={tr("wp12.ads.317")} value={data.buildings.length} />
        <StatTile label={tr("wp12.ads.318")} value={stats.rooms} />
        <StatTile label={tr("wp12.ads.319")} value={stats.withCapacity ? tp("wp12.ads.320", Number(stats.capacity), { p0: stats.capacity }) : tr("wp12.ads.321")} hint={stats.withCapacity && stats.withCapacity < stats.rooms ? tp("wp12.ads.322", stats.withCapacity, { p0: stats.withCapacity }) : undefined} />
        <StatTile label={tr("wp12.ads.323")} value={stats.noResp} />
        <StatTile label={tr("wp12.ads.280")} value={stats.maintenance} />
        <StatTile label={tr("wp12.ads.281")} value={stats.closed} />
      </View>
      {stats.byCat.length ? <SChips label={tr("wp12.ads.324")} value={cat || "all"} onChange={(v) => setCat(v === "all" ? "" : (v as RoomCat))} items={[{ key: "all", label: tr("wp12.adm.83") }, ...stats.byCat.map((c) => ({ key: c.cat, label: CATS[c.cat], count: c.count }))]} /> : null}
      {!data.buildings.length ? (
        <>
          <DataState empty emptyTitle={tr("wp12.ads.325")} emptyHint={canCreate ? tr("wp12.ads.326") : tr("wp12.ads.327")} />
          {canCreate ? <StaffActions><Button title={tr("wp12.ads.328")} onPress={() => setEditB({ floors: 1, has_basement: false })} /></StaffActions> : null}
        </>
      ) : (
        <>
          <SChips label={tr("wp12.ads.317")} value={bid} onChange={setBid} items={data.buildings.map((b) => ({ key: b.id, label: b.name }))} />
          <StaffActions>
            {canCreate ? <Button title={tr("wp12.ads.329")} variant="secondary" onPress={() => setEditB({ floors: 1, has_basement: false })} /> : null}
            {canCreate && building ? <Button title={tr("wp12.ads.330")} onPress={() => setEditR({ building_id: building.id, category: "classroom", floor: 0, status: "ready" })} /> : null}
          </StaffActions>
          <SSearch value={search} onChange={setSearch} placeholder={tr("wp12.ads.331")} label={tr("wp12.ads.332")} />
          <SChips label={tr("wp12.adm.52")} value={status || "all"} onChange={(v) => setStatus(v === "all" ? "" : v)} items={[{ key: "all", label: tr("wp12.adm.53") }, ...Object.entries(ROOM_STATUS).map(([k, v]) => ({ key: k, label: v }))]} />
          {building && bs ? (
            <StaffRow icon={Building2} tone="blue" title={building.name} lines={[tp("wp12.ads.333", bs.rooms, { p0: ltr(building.floors), p1: building.floors === 1 ? tr("wp12.ads.334") : tr("wp12.ads.335"), p2: building.has_basement ? tr("wp12.ads.336") : "", p3: ltr(bs.rooms) }), building.notes, ...bs.byCat.map((c) => `${CATS[c.cat]}: ${ltr(c.count)}`)]}>
              {canEdit ? <StaffActions><Button title={tr("wp12.ads.337")} variant="secondary" onPress={() => setEditB(building)} /></StaffActions> : null}
            </StaffRow>
          ) : null}
          {building ? floorsOf(building).map((f) => {
            const list = shown.filter((r) => r.floor === f);
            return (
              <View key={f} style={{ gap: 8 }}>
                <SSection title={tp("wp12.ads.338", list.length, { p0: floorLabel(f), p1: ltr(list.length) })} />
                {!list.length ? <AppText color={P.muted} style={{ fontSize: 12.5 }}>{shown.length !== inBuilding.length ? tr("wp12.ads.339") : tr("wp12.ads.340")}</AppText> : null}
                {list.map((r) => (
                  <StaffRow key={r.id} icon={ICON[r.category] ?? Square} tone={STATUS_TONE[r.status] ?? "mint"} title={r.name} onPress={() => setView(r)}
                    chips={r.status !== "ready" ? [{ label: ROOM_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] ?? "muted" }] : []}
                    lines={[`${CATS[r.category]}${r.code ? ` · ${ltr(r.code)}` : ""}`, tr("wp12.ads.341", { p0: r.resp_name ?? r.resp_title ?? tr("wp12.ads.323"), p1: r.capacity != null ? tr("wp12.ads.342", { p0: ltr(r.capacity) }) : "" })]} />
                ))}
              </View>
            );
          }) : null}
        </>
      )}
      {editB ? <BuildingSheet org={org} school={school} init={editB} onClose={() => setEditB(null)} onSaved={(id) => { setBid(id); setEditB(null); q.reload(); }} onDeleted={() => { setEditB(null); q.reload(); }} canDelete={canEdit} /> : null}
      {editR && data.buildings.length > 0 ? <RoomSheet org={org} school={school} buildings={data.buildings} init={editR} onClose={() => setEditR(null)} onSaved={() => { setEditR(null); q.reload(); }} /> : null}
      {view ? <RoomView org={org} room={view} building={data.buildings.find((b) => b.id === view.building_id)} canEdit={canEdit} onClose={() => setView(null)} onEdit={() => { setEditR(view); setView(null); }} onDeleted={() => { setView(null); q.reload(); }} /> : null}
    </>
  );
};

const BuildingSheet: React.FC<{ org: string; school: string; init: Partial<Building>; canDelete: boolean; onClose: () => void; onSaved: (id: string) => void; onDeleted: () => void }> = ({ org, school, init, canDelete, onClose, onSaved, onDeleted }) => {
  const [f, setF] = useState({ name: init.name ?? "", floors: String(init.floors ?? 1), has_basement: !!init.has_basement, notes: init.notes ?? "" });
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  const save = () => run(async () => { const id = await fmSaveBuilding(org, { id: init.id ?? null, school_id: school, name: f.name, floors: Number(f.floors), has_basement: f.has_basement, notes: f.notes, image_file_id: init.image_file_id ?? null }); onSaved(id); }, tr("wp12.ads.343"));
  return (
    <FormSheet visible title={init.id ? tr("wp12.ads.337") : tr("wp12.ads.328")} onClose={onClose}>
      {node}
      <TextField label={tr("wp12.ads.344")} value={f.name} onChangeText={(v) => setF({ ...f, name: v })} placeholder={tr("wp12.ads.345")} />
      <TextField label={tr("wp12.ads.346")} value={f.floors} onChangeText={(v) => setF({ ...f, floors: v.replace(/[^0-9]/g, "") })} keyboardType="number-pad" ltr />
      <CheckRow label={tr("wp12.ads.347")} on={f.has_basement} onChange={(v) => setF({ ...f, has_basement: v })} />
      <TextField label={tr("wp12.ads.163")} value={f.notes} onChangeText={(v) => setF({ ...f, notes: v })} multiline placeholder={tr("wp12.ads.348")} />
      <StaffActions>
        <Button title={tr("wp12.adm.120")} disabled={busy} onPress={save} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} />
        {init.id && canDelete ? <Button title={tr("wp12.adm.118")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp12.ads.349"), undefined, tr("wp12.adm.118"))) await run(async () => { await fmDelete(org, "building", init.id!); onDeleted(); }, tr("wp12.ads.350")); }} /> : null}
      </StaffActions>
      {ask.node}
    </FormSheet>
  );
};

/** اختيار المخوَّل: بحث بالاسم ضمن منسوبي الفرع المصرّح لهم (people_pick: facility_resp). */
const PersonPick: React.FC<{ org: string; school: string; value: string; initName: string | null; onChange: (id: string) => void }> = ({ org, school, value, initName, onChange }) => {
  const { P } = usePal();

  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const chosen = useLoad(() => (value ? facilityPeopleByIds(school, org, [value]) : Promise.resolve([] as Person[])), [value, school]);
  const list = useLoad(() => (open ? pickFacilityPeople(school, org, dq) : Promise.resolve([] as Person[])), [open, dq, school]);
  const p = chosen.data?.[0];
  return (
    <View style={{ gap: 8 }}>
      <KV k={tr("wp12.ads.351")} v={value ? `${p?.full_name ?? initName ?? "…"}${p?.roles.length ? ` — ${rolesLabel(p.roles)}` : ""}` : tr("wp12.ads.352")} />
      <StaffActions>
        <Button title={open ? tr("wp12.ads.353") : tr("wp12.ads.313")} variant="secondary" onPress={() => setOpen(!open)} />
        {value ? <Button title={tr("wp12.adm.267")} variant="ghost" onPress={() => onChange("")} /> : null}
      </StaffActions>
      {open ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder={tr("wp12.ads.354")} label={tr("wp12.ads.355")} />
          {list.loading ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : !(list.data ?? []).length ? <AppText color={P.muted} style={{ fontSize: 12.5 }}>{tr("wp12.ads.356")}</AppText> : (
            (list.data ?? []).map((x) => (
              <StaffRow key={x.user_id} icon={UserRound} tone={x.user_id === value ? "mint" : "muted"} title={x.full_name} lines={[rolesLabel(x.roles), x.job_title]} onPress={() => { onChange(x.user_id); setOpen(false); }} />
            ))
          )}
        </>
      ) : null}
    </View>
  );
};

const RoomSheet: React.FC<{ org: string; school: string; buildings: Building[]; init: Partial<Room>; onClose: () => void; onSaved: () => void }> = ({ org, school, buildings, init, onClose, onSaved }) => {
  const [f, setF] = useState({
    building_id: init.building_id ?? buildings[0]!.id, category: (init.category ?? "classroom") as RoomCat, name: init.name ?? "", code: init.code ?? "", floor: init.floor ?? 0,
    capacity: init.capacity != null ? String(init.capacity) : "", area: init.area != null ? String(init.area) : "", status: init.status ?? "ready",
    resp_user: init.resp_user ?? "", resp_title: init.resp_title ?? "", resp_phone: init.resp_phone ?? "", resp_notes: init.resp_notes ?? "", equipment: init.equipment ?? "", notes: init.notes ?? "",
  });
  const [tried, setTried] = useState(false);
  const { busy, run, node } = useRunner();
  const b = buildings.find((x) => x.id === f.building_id);
  const problems = roomProblems(f, b);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const save = () => { setTried(true); if (problems.length) return; void run(() => fmSaveRoom(org, { ...f, id: init.id ?? null, resp_user: f.resp_user || null, resp_phone: null }), tr("wp12.ads.357"), onSaved); };
  return (
    <FormSheet visible title={init.id ? tr("wp12.ads.358") : tr("wp12.ads.330")} onClose={onClose}>
      {node}
      <PickField label={tr("wp12.ads.260")} value={f.category} onChange={(v) => setF({ ...f, category: v as RoomCat })} options={CAT_ORDER.map((k) => ({ value: k, label: CATS[k] }))} />
      <TextField label={tr("wp12.ads.359")} value={f.name} onChangeText={set("name")} placeholder={tr("wp12.ads.360")} />
      <TextField label={tr("wp12.ads.361")} value={f.code} onChangeText={set("code")} ltr placeholder="A-104" />
      <PickField label={tr("wp12.adm.52")} value={f.status} onChange={set("status")} options={Object.entries(ROOM_STATUS).map(([k, v]) => ({ value: k, label: v }))} />
      <PickField label={tr("wp12.ads.362")} value={f.building_id} onChange={(v) => setF({ ...f, building_id: v, floor: 0 })} options={buildings.map((x) => ({ value: x.id, label: x.name }))} />
      <PickField label={tr("wp12.ads.363")} value={String(f.floor)} onChange={(v) => setF({ ...f, floor: Number(v) })} options={b ? floorsOf(b).slice().reverse().map((x) => ({ value: String(x), label: floorLabel(x) })) : []} />
      <TextField label={tr("wp12.ads.364")} value={f.capacity} onChangeText={set("capacity")} keyboardType="number-pad" ltr placeholder={tr("wp12.ads.365")} />
      <TextField label={tr("wp12.ads.366")} value={f.area} onChangeText={set("area")} keyboardType="decimal-pad" ltr />
      <TextField label={tr("wp12.ads.367")} value={f.equipment} onChangeText={set("equipment")} multiline placeholder={tr("wp12.ads.368")} />
      <SSection title={tr("wp12.ads.369")} />
      <PersonPick org={org} school={school} value={f.resp_user} initName={init.resp_name ?? null} onChange={(id) => setF({ ...f, resp_user: id })} />
      <TextField label={tr("wp12.ads.370")} value={f.resp_title} onChangeText={set("resp_title")} placeholder={tr("wp12.ads.371")} />
      <TextField label={tr("wp12.ads.372")} value={f.resp_notes} onChangeText={set("resp_notes")} multiline placeholder={tr("wp12.ads.373")} />
      <TextField label={tr("wp12.ads.163")} value={f.notes} onChangeText={set("notes")} multiline />
      {tried && problems.length ? <Notice tone="error">{problems.join(tr("wp12.adm.94"))}</Notice> : null}
      <StaffActions><Button title={tr("wp12.adm.120")} disabled={busy} onPress={save} /><Button title={tr("wp12.adm.121")} variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const RoomView: React.FC<{ org: string; room: Room; building: Building | undefined; canEdit: boolean; onClose: () => void; onEdit: () => void; onDeleted: () => void }> = ({ org, room, building, canEdit, onClose, onEdit, onDeleted }) => {
  const { P } = usePal();

  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <FormSheet visible title={room.name} onClose={onClose}>
      {node}
      <KV k={tr("wp12.ads.260")} v={CATS[room.category]} />
      {room.code ? <KV k={tr("wp12.ads.374")} v={ltr(room.code)} /> : null}
      <KV k={tr("wp12.adm.364")} v={`${building?.name ?? ""} — ${floorLabel(room.floor)}`} />
      <KV k={tr("wp12.adm.52")} v={ROOM_STATUS[room.status] ?? room.status} />
      <KV k={tr("wp12.ads.375")} v={room.capacity != null ? tp("wp12.ads.320", Number(room.capacity), { p0: ltr(room.capacity) }) : tr("wp12.ads.321")} />
      {room.area != null ? <KV k={tr("wp12.ads.376")} v={tr("wp12.ads.377", { p0: ltr(room.area) })} /> : null}
      {room.equipment ? <KV k={tr("wp12.ads.367")} v={room.equipment} /> : null}
      <SSection title={tr("wp12.ads.369")} />
      {!room.resp_user && !room.resp_title ? <AppText color={P.muted} style={{ fontSize: 13 }}>{tr("wp12.ads.378")}</AppText> : (
        <>
          <KV k={tr("wp12.ads.379")} v={room.resp_name ? `${room.resp_name}${room.resp_roles.length ? ` — ${rolesLabel(room.resp_roles)}` : ""}` : tr("wp12.ads.380")} />
          {room.resp_title ? <KV k={tr("wp12.ads.381")} v={room.resp_title} /> : null}
          {room.resp_notes ? <AppText color={P.muted} style={{ fontSize: 12.5, lineHeight: 19 }}>{room.resp_notes}</AppText> : null}
        </>
      )}
      {room.notes ? <AppText color={P.muted} style={{ fontSize: 13, lineHeight: 20 }}>{room.notes}</AppText> : null}
      {canEdit ? (
        <StaffActions>
          <Button title={tr("wp12.adm.95")} onPress={onEdit} />
          <Button title={tr("wp12.adm.118")} variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(tr("wp12.ads.382", { p0: room.name }), undefined, tr("wp12.adm.118"))) await run(async () => { await fmDelete(org, "room", room.id); onDeleted(); }, tr("wp12.ads.383")); }} />
        </StaffActions>
      ) : null}
      {ask.node}
    </FormSheet>
  );
};

/** للمعاينة في harness فقط. */
export const PREVIEW_PARTS = { BuildingSheet, RoomSheet, RoomView };
