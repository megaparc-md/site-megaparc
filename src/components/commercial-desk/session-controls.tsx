"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Drawer } from "@/components/commercial-desk/cards";
import { useDeskText } from "@/components/commercial-desk/i18n";
import { Icon } from "@/components/commercial-desk/icons";
import { useFmt } from "@/components/commercial-desk/labels";
import { deskStore, type DeskDevice } from "@/components/visit-planner/remote";
import { useDeskRemote } from "@/components/visit-planner/use-store";

/**
 * COMMERCIAL DESK — Stage A (OWNER, 03.12.2026): the session controls, kept apart from the Desk's layout (they reuse its drawer, its
 * buttons «cd-btn is-primary | is-secondary | is-tertiary» and its words in RO / RU / EN — i18n.ts «session»; the transport's own sentences
 * (an action's label, a refusal) go through fmt.server — server-text.ts).
 *
 *   StepUpDialog    a critical action the server answered with «step_up» waits here: the bot sends a six-digit code to the employee's
 *                   private chat, the employee types it, the action runs again. Cancelled — nothing is done.
 *   DevicesDrawer   the employee's own sessions (devices): sign one out, or «sign out on every device» (the server may ask for the
 *                   step-up first). The list never carries a token.
 */
export function StepUpDialog() {
  const { stepUp } = useDeskRemote();
  const t = useDeskText();
  const fmt = useFmt();
  const [code, setCode] = useState("");
  const close = useCallback(() => { setCode(""); deskStore.stepUpCancel(); }, []);
  if (!stepUp) return null;
  const s = t.session;
  const busy = stepUp.phase === "checking";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (/^\d{6}$/.test(code.trim())) void deskStore.stepUpConfirm(code.trim()).then(() => setCode(""));
  };
  return (
    <Drawer title={s.stepUpTitle} kicker={s.stepUpKicker} onClose={close}>
      <p className="cd-muted">{s.stepUpLead(fmt.server(stepUp.label))}</p>
      {stepUp.error ? <p className="cd-error" role="alert"><Icon name="alert" size={16} /><span>{fmt.server(stepUp.error)}</span></p> : null}
      {stepUp.phase === "ask" || (busy && !code) ? (
        <div className="cd-actions">
          <button type="button" className="cd-btn is-primary" disabled={busy} onClick={() => void deskStore.stepUpRequest()}><Icon name="telegram" size={16} /><span>{s.getCode}</span></button>
          <button type="button" className="cd-btn is-tertiary" onClick={close}>{t.common.cancel}</button>
        </div>
      ) : (
        <form className="cd-form" onSubmit={submit}>
          <label className="cd-field"><span className="cd-field__label">{s.code}</span><input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D+/g, "").slice(0, 6))} autoFocus /></label>
          <div className="cd-actions">
            <button type="submit" className="cd-btn is-primary" disabled={busy || code.length !== 6}><Icon name="shield" size={16} /><span>{s.confirm}</span></button>
            <button type="button" className="cd-btn is-secondary" disabled={busy} onClick={() => void deskStore.stepUpRequest()}>{s.resend}</button>
            <button type="button" className="cd-btn is-tertiary" onClick={close}>{t.common.cancel}</button>
          </div>
        </form>
      )}
    </Drawer>
  );
}

export function DevicesDrawer({ onClose }: { onClose: () => void }) {
  const t = useDeskText();
  const s = t.session;
  const [devices, setDevices] = useState<DeskDevice[] | null | undefined>(undefined);
  const load = useCallback(() => { void deskStore.sessions().then(setDevices); }, []);
  useEffect(load, [load]);
  const when = (ms: number) => new Date(ms).toLocaleString(t.intl, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  return (
    <Drawer title={s.devices} kicker={s.devicesKicker} onClose={onClose}>
      {devices === undefined ? <p className="cd-muted">{t.common.loading}</p> : devices === null ? <p className="cd-muted">{s.unavailable}</p> : (
        <ul className="cd-people">
          {devices.map((device) => (
            <li key={device.id ?? `${device.createdAt}`}>
              <div className="cd-people__head">
                <div className="cd-people__who">
                  <b>{device.device || "—"}</b>
                  {device.current ? <p className="cd-people__roles"><span className="cd-tag">{s.thisDevice}</span></p> : null}
                </div>
                {device.id ? <button type="button" className="cd-btn is-tertiary is-sm" onClick={() => void deskStore.revokeDevice(device.id as string).then((done) => { if (done && !device.current) load(); })}><Icon name="logout" size={14} /><span>{s.signOutDevice}</span></button> : null}
              </div>
              <div className="cd-people__meta">
                <span><Icon name="clock" size={14} />{s.line(when(device.createdAt), when(device.lastSeenAt))}</span>
                <span><Icon name={device.mode === "cookie" ? "shield" : "desk"} size={14} />{device.mode === "cookie" ? s.trusted(when(device.endsAt)) : s.tab(when(device.endsAt))}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="cd-actions"><button type="button" className="cd-btn is-secondary" onClick={() => { onClose(); void deskStore.signOutEverywhere(); }}><Icon name="logout" size={16} /><span>{s.everywhere}</span></button></div>
      <p className="cd-muted">{s.everywhereNote}</p>
    </Drawer>
  );
}
