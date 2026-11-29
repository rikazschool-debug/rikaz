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

const CATS: Record<RoomCat, string> = {
  classroom: "الفصول الدراسية", lab: "المختبرات", workshop: "المعامل", hall: "القاعات", library: "المكتبة ومصادر التعلم", office: "المكاتب الإدارية", staff: "غرف المعلمين", clinic: "العيادة",
  prayer: "المصلى", sports: "الصالات والملاعب", canteen: "المقصف", storage: "المستودعات", restroom: "دورات المياه", other: "أخرى",
};
const CAT_ORDER = Object.keys(CATS) as RoomCat[];
const ROOM_STATUS: Record<string, string> = { ready: "جاهزة", maintenance: "تحت الصيانة", closed: "مغلقة" };
const STATUS_TONE: Record<string, StaffTone> = { ready: "mint", maintenance: "amber", closed: "danger" };
const ICON: Record<RoomCat, typeof School> = { classroom: School, lab: FlaskConical, workshop: SlidersHorizontal, hall: Users, library: Library, office: Briefcase, staff: Coffee, clinic: HeartPulse, prayer: Home, sports: Trophy, canteen: Coffee, storage: Package, restroom: Square, other: Square };
const PERSON_ROLE: Record<string, string> = { org_owner: "مالك المؤسسة", principal: "مدير المدرسة", vice_principal: "وكيل", dept_head: "رئيس قسم", supervisor: "مشرف تربوي", student_affairs: "شؤون الطلاب", teacher: "معلم", student: "طالب", guardian: "ولي أمر", counselor: "مرشد", nurse: "التوجيه الصحي", security: "الأمن" };
const rolesLabel = (rs: string[]) => rs.map((r) => PERSON_ROLE[r] ?? r).join("، ");
const ORD = ["الأرضي", "الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"];
const floorLabel = (f: number) => (f < 0 ? "القبو" : f === 0 ? "الدور الأرضي" : `الدور ${ORD[f] ?? f}`);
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
  if (!b) out.push("اختر المبنى");
  if (!p.name.trim()) out.push("اكتب اسم الغرفة");
  if (b && (p.floor >= b.floors || (p.floor < 0 && !b.has_basement) || p.floor < -1)) out.push("الدور غير موجود في هذا المبنى");
  if (p.capacity && (!/^\d+$/.test(p.capacity) || Number(p.capacity) > 5000)) out.push("السعة رقم صحيح من 0 إلى 5000");
  if (p.area && !(Number(p.area) > 0)) out.push("المساحة رقم أكبر من صفر");
  if (!p.resp_user && (p.resp_title?.trim() || p.resp_notes?.trim())) out.push("اختر اسم المخوَّل من منسوبي الفرع");
  return out;
}

export const StaffSchoolMap: React.FC<{ onBack: () => void }> = ({ onBack }) => {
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
  const body = !org ? <DataState empty emptyTitle="اختر المجموعة أولًا" />
    : caps.loading && !caps.data ? <DataState loading />
    : caps.error || !caps.data ? <DataState error onRetry={caps.reload} />
    : !visible.length ? <Notice tone="info" title="ليست لديك صلاحية لهذه الصفحة في السياق الحالي.">بدّل الدور أو المدرسة من حسابي.</Notice>
    : (
      <>
        <AppText color="#6B7F79" style={{ fontSize: 12, lineHeight: 18 }}>مباني الفرع وأدوارها وكل غرفها مصنّفة، مع المسؤول المخوَّل عن كل غرفة.</AppText>
        {visible.length > 1 ? <PickField label="الفرع" value={school} onChange={setSchool} options={visible.map((s) => ({ value: s.id, label: s.name }))} /> : null}
        {cap ? <Board key={cap.id} org={org} school={cap.id} canCreate={cap.create} canEdit={cap.edit} /> : null}
      </>
    );
  return <SSubPage title="الخريطة المدرسية" subtitle="المباني والمرافق" onBack={onBack} refreshing={caps.loading} onRefresh={caps.reload}>{body}</SSubPage>;
};

const Board: React.FC<{ org: string; school: string; canCreate: boolean; canEdit: boolean }> = ({ org, school, canCreate, canEdit }) => {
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
        <StatTile label="المباني" value={data.buildings.length} />
        <StatTile label="الغرف" value={stats.rooms} />
        <StatTile label="السعة المسجّلة" value={stats.withCapacity ? `${stats.capacity} مقعد` : "لم تُسجَّل"} hint={stats.withCapacity && stats.withCapacity < stats.rooms ? `من ${stats.withCapacity} غرفة فقط` : undefined} />
        <StatTile label="بلا مسؤول" value={stats.noResp} />
        <StatTile label="تحت الصيانة" value={stats.maintenance} />
        <StatTile label="مغلقة" value={stats.closed} />
      </View>
      {stats.byCat.length ? <SChips label="الغرف حسب التصنيف" value={cat || "all"} onChange={(v) => setCat(v === "all" ? "" : (v as RoomCat))} items={[{ key: "all", label: "الكل" }, ...stats.byCat.map((c) => ({ key: c.cat, label: CATS[c.cat], count: c.count }))]} /> : null}
      {!data.buildings.length ? (
        <>
          <DataState empty emptyTitle="لا توجد مبانٍ مسجّلة لهذا الفرع" emptyHint={canCreate ? "ابدأ بإضافة المبنى وعدد أدواره، ثم أضف الغرف." : "لم تُسجَّل خريطة الفرع بعد."} />
          {canCreate ? <StaffActions><Button title="إضافة مبنى" onPress={() => setEditB({ floors: 1, has_basement: false })} /></StaffActions> : null}
        </>
      ) : (
        <>
          <SChips label="المباني" value={bid} onChange={setBid} items={data.buildings.map((b) => ({ key: b.id, label: b.name }))} />
          <StaffActions>
            {canCreate ? <Button title="مبنى" variant="secondary" onPress={() => setEditB({ floors: 1, has_basement: false })} /> : null}
            {canCreate && building ? <Button title="إضافة غرفة" onPress={() => setEditR({ building_id: building.id, category: "classroom", floor: 0, status: "ready" })} /> : null}
          </StaffActions>
          <SSearch value={search} onChange={setSearch} placeholder="اسم الغرفة أو رقمها أو المسؤول" label="بحث في الغرف" />
          <SChips label="الحالة" value={status || "all"} onChange={(v) => setStatus(v === "all" ? "" : v)} items={[{ key: "all", label: "كل الحالات" }, ...Object.entries(ROOM_STATUS).map(([k, v]) => ({ key: k, label: v }))]} />
          {building && bs ? (
            <StaffRow icon={Building2} tone="blue" title={building.name} lines={[`${ltr(building.floors)} ${building.floors === 1 ? "دور" : "أدوار"}${building.has_basement ? " + قبو" : ""} · ${ltr(bs.rooms)} غرفة`, building.notes, ...bs.byCat.map((c) => `${CATS[c.cat]}: ${ltr(c.count)}`)]}>
              {canEdit ? <StaffActions><Button title="تعديل المبنى" variant="secondary" onPress={() => setEditB(building)} /></StaffActions> : null}
            </StaffRow>
          ) : null}
          {building ? floorsOf(building).map((f) => {
            const list = shown.filter((r) => r.floor === f);
            return (
              <View key={f} style={{ gap: 8 }}>
                <SSection title={`${floorLabel(f)} · ${ltr(list.length)} غرفة`} />
                {!list.length ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>{shown.length !== inBuilding.length ? "لا نتائج في هذا الدور" : "لا توجد غرف مسجّلة"}</AppText> : null}
                {list.map((r) => (
                  <StaffRow key={r.id} icon={ICON[r.category] ?? Square} tone={STATUS_TONE[r.status] ?? "mint"} title={r.name} onPress={() => setView(r)}
                    chips={r.status !== "ready" ? [{ label: ROOM_STATUS[r.status] ?? r.status, tone: STATUS_TONE[r.status] ?? "muted" }] : []}
                    lines={[`${CATS[r.category]}${r.code ? ` · ${ltr(r.code)}` : ""}`, `المسؤول: ${r.resp_name ?? r.resp_title ?? "بلا مسؤول"}${r.capacity != null ? ` · ${ltr(r.capacity)} مقعد` : ""}`]} />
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
  const save = () => run(async () => { const id = await fmSaveBuilding(org, { id: init.id ?? null, school_id: school, name: f.name, floors: Number(f.floors), has_basement: f.has_basement, notes: f.notes, image_file_id: init.image_file_id ?? null }); onSaved(id); }, "حُفظ المبنى");
  return (
    <FormSheet visible title={init.id ? "تعديل المبنى" : "إضافة مبنى"} onClose={onClose}>
      {node}
      <TextField label="اسم المبنى" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} placeholder="المبنى الرئيسي" />
      <TextField label="عدد الأدوار (مع الأرضي)" value={f.floors} onChangeText={(v) => setF({ ...f, floors: v.replace(/[^0-9]/g, "") })} keyboardType="number-pad" ltr />
      <CheckRow label="يوجد قبو" on={f.has_basement} onChange={(v) => setF({ ...f, has_basement: v })} />
      <TextField label="ملاحظات" value={f.notes} onChangeText={(v) => setF({ ...f, notes: v })} multiline placeholder="المداخل، المخارج، نقاط التجمع…" />
      <StaffActions>
        <Button title="حفظ" disabled={busy} onPress={save} /><Button title="إلغاء" variant="secondary" onPress={onClose} />
        {init.id && canDelete ? <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm("حذف المبنى؟ يجب أن يكون بلا غرف.", undefined, "حذف")) await run(async () => { await fmDelete(org, "building", init.id!); onDeleted(); }, "حُذف المبنى"); }} /> : null}
      </StaffActions>
      {ask.node}
    </FormSheet>
  );
};

/** اختيار المخوَّل: بحث بالاسم ضمن منسوبي الفرع المصرّح لهم (people_pick: facility_resp). */
const PersonPick: React.FC<{ org: string; school: string; value: string; initName: string | null; onChange: (id: string) => void }> = ({ org, school, value, initName, onChange }) => {
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDq(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  const chosen = useLoad(() => (value ? facilityPeopleByIds(school, org, [value]) : Promise.resolve([] as Person[])), [value, school]);
  const list = useLoad(() => (open ? pickFacilityPeople(school, org, dq) : Promise.resolve([] as Person[])), [open, dq, school]);
  const p = chosen.data?.[0];
  return (
    <View style={{ gap: 8 }}>
      <KV k="اسم المخوَّل" v={value ? `${p?.full_name ?? initName ?? "…"}${p?.roles.length ? ` — ${rolesLabel(p.roles)}` : ""}` : "لم يُختر بعد"} />
      <StaffActions>
        <Button title={open ? "إخفاء القائمة" : "اختر اسم المخوَّل من منسوبي الفرع"} variant="secondary" onPress={() => setOpen(!open)} />
        {value ? <Button title="إزالة" variant="ghost" onPress={() => onChange("")} /> : null}
      </StaffActions>
      {open ? (
        <>
          <SSearch value={q} onChange={setQ} placeholder="ابحث بالاسم" label="بحث في المنسوبين" />
          {list.loading ? <DataState loading /> : list.error ? <DataState error onRetry={list.reload} /> : !(list.data ?? []).length ? <AppText color="#6B7F79" style={{ fontSize: 12.5 }}>لا نتائج</AppText> : (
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
  const save = () => { setTried(true); if (problems.length) return; void run(() => fmSaveRoom(org, { ...f, id: init.id ?? null, resp_user: f.resp_user || null, resp_phone: null }), "حُفظت الغرفة", onSaved); };
  return (
    <FormSheet visible title={init.id ? "تعديل الغرفة" : "إضافة غرفة"} onClose={onClose}>
      {node}
      <PickField label="التصنيف" value={f.category} onChange={(v) => setF({ ...f, category: v as RoomCat })} options={CAT_ORDER.map((k) => ({ value: k, label: CATS[k] }))} />
      <TextField label="اسم الغرفة" value={f.name} onChangeText={set("name")} placeholder="مختبر العلوم 1" />
      <TextField label="الرقم أو الرمز" value={f.code} onChangeText={set("code")} ltr placeholder="A-104" />
      <PickField label="الحالة" value={f.status} onChange={set("status")} options={Object.entries(ROOM_STATUS).map(([k, v]) => ({ value: k, label: v }))} />
      <PickField label="المبنى" value={f.building_id} onChange={(v) => setF({ ...f, building_id: v, floor: 0 })} options={buildings.map((x) => ({ value: x.id, label: x.name }))} />
      <PickField label="الدور" value={String(f.floor)} onChange={(v) => setF({ ...f, floor: Number(v) })} options={b ? floorsOf(b).slice().reverse().map((x) => ({ value: String(x), label: floorLabel(x) })) : []} />
      <TextField label="السعة (مقاعد)" value={f.capacity} onChangeText={set("capacity")} keyboardType="number-pad" ltr placeholder="اتركها فارغة إن لم تُعرف" />
      <TextField label="المساحة (م²)" value={f.area} onChangeText={set("area")} keyboardType="decimal-pad" ltr />
      <TextField label="التجهيزات" value={f.equipment} onChangeText={set("equipment")} multiline placeholder="سبورة تفاعلية، 24 جهاز حاسب، خزانة مواد…" />
      <SSection title="المسؤول المخوَّل" />
      <PersonPick org={org} school={school} value={f.resp_user} initName={init.resp_name ?? null} onChange={(id) => setF({ ...f, resp_user: id })} />
      <TextField label="صفته أو مسمّاه" value={f.resp_title} onChangeText={set("resp_title")} placeholder="محضّر المختبر" />
      <TextField label="تفاصيل التخويل" value={f.resp_notes} onChangeText={set("resp_notes")} multiline placeholder="أوقات التواجد، من يُسلَّم المفتاح، البديل عند الغياب…" />
      <TextField label="ملاحظات" value={f.notes} onChangeText={set("notes")} multiline />
      {tried && problems.length ? <Notice tone="error">{problems.join("، ")}</Notice> : null}
      <StaffActions><Button title="حفظ" disabled={busy} onPress={save} /><Button title="إلغاء" variant="secondary" onPress={onClose} /></StaffActions>
    </FormSheet>
  );
};

const RoomView: React.FC<{ org: string; room: Room; building: Building | undefined; canEdit: boolean; onClose: () => void; onEdit: () => void; onDeleted: () => void }> = ({ org, room, building, canEdit, onClose, onEdit, onDeleted }) => {
  const { busy, run, node } = useRunner();
  const ask = useStaffAsk();
  return (
    <FormSheet visible title={room.name} onClose={onClose}>
      {node}
      <KV k="التصنيف" v={CATS[room.category]} />
      {room.code ? <KV k="الرقم" v={ltr(room.code)} /> : null}
      <KV k="المكان" v={`${building?.name ?? ""} — ${floorLabel(room.floor)}`} />
      <KV k="الحالة" v={ROOM_STATUS[room.status] ?? room.status} />
      <KV k="السعة" v={room.capacity != null ? `${ltr(room.capacity)} مقعد` : "لم تُسجَّل"} />
      {room.area != null ? <KV k="المساحة" v={`${ltr(room.area)} م²`} /> : null}
      {room.equipment ? <KV k="التجهيزات" v={room.equipment} /> : null}
      <SSection title="المسؤول المخوَّل" />
      {!room.resp_user && !room.resp_title ? <AppText color="#6B7F79" style={{ fontSize: 13 }}>لم يُحدَّد مسؤول لهذه الغرفة.</AppText> : (
        <>
          <KV k="الاسم" v={room.resp_name ? `${room.resp_name}${room.resp_roles.length ? ` — ${rolesLabel(room.resp_roles)}` : ""}` : "لم يُختر اسم المخوَّل — اضغط «تعديل» لاختياره"} />
          {room.resp_title ? <KV k="الصفة" v={room.resp_title} /> : null}
          {room.resp_notes ? <AppText color="#6B7F79" style={{ fontSize: 12.5, lineHeight: 19 }}>{room.resp_notes}</AppText> : null}
        </>
      )}
      {room.notes ? <AppText color="#6B7F79" style={{ fontSize: 13, lineHeight: 20 }}>{room.notes}</AppText> : null}
      {canEdit ? (
        <StaffActions>
          <Button title="تعديل" onPress={onEdit} />
          <Button title="حذف" variant="ghost" disabled={busy} onPress={async () => { if (await ask.confirm(`حذف «${room.name}» من الخريطة؟`, undefined, "حذف")) await run(async () => { await fmDelete(org, "room", room.id); onDeleted(); }, "حُذفت الغرفة"); }} />
        </StaffActions>
      ) : null}
      {ask.node}
    </FormSheet>
  );
};

/** للمعاينة في harness فقط. */
export const PREVIEW_PARTS = { BuildingSheet, RoomSheet, RoomView };
