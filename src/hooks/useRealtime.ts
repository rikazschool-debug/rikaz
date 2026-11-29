import { useEffect, useRef } from "react";
import { supabase } from "../api/client";

export type RealtimeSpec = { event: "INSERT" | "UPDATE" | "DELETE" | "*"; table: string; filter?: string };

/**
 * اشتراك postgres_changes كما في الويب (thread.tsx / communication.tsx): RLS تبقى سارية فيصل الحدث للأعضاء فقط.
 * يُلغى الاشتراك عند إزالة الشاشة. الفشل صامت (يفتح على السحب للتحديث)؛ الاستدعاءات المتتالية تُدمج خلال 400ms.
 * `onSubscribed`: تحديث عند (إعادة) الاتصال كما يفعل thread.tsx.
 */
export function useRealtime(name: string, specs: RealtimeSpec[], onEvent: () => void, enabled = true, onSubscribed = false) {
  const cb = useRef(onEvent);
  cb.current = onEvent;
  const key = JSON.stringify(specs);
  useEffect(() => {
    if (!enabled || !specs.length) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const fire = () => { if (timer) return; timer = setTimeout(() => { timer = null; try { cb.current(); } catch { /* ignore */ } }, 400); };
    let ch: ReturnType<typeof supabase.channel> | null = null;
    try {
      ch = supabase.channel(`${name}-${Math.random().toString(36).slice(2)}`);
      for (const s of specs) ch = ch.on("postgres_changes" as never, { event: s.event, schema: "public", table: s.table, ...(s.filter ? { filter: s.filter } : {}) } as never, fire as never);
      ch.subscribe((status: string) => { if (status === "SUBSCRIBED" && onSubscribed) fire(); });
    } catch { ch = null; }
    return () => { if (timer) clearTimeout(timer); if (ch) { try { void supabase.removeChannel(ch); } catch { /* ignore */ } } };
  }, [name, key, enabled, onSubscribed]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** صندوق المحادثات: كما في communication.tsx (أعضاء المحادثات وإدراج الرسائل). */
export const INBOX_SPECS: RealtimeSpec[] = [{ event: "*", table: "conversation_members" }, { event: "INSERT", table: "messages" }];
