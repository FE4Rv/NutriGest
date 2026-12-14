import { CSSProperties, MouseEvent, useCallback, useEffect, useMemo, useState } from "react";
import AppointmentDialog, { AppointmentDraft, draftFromAppointment } from "../components/AppointmentDialog";
import { Appointment, appointmentDate, appointmentTime, listAppointments } from "../appointments";
import {
  addDays,
  formatWeekday,
  formatWeekRange,
  minutesToTime,
  parseIsoDate,
  startOfWeek,
  timeToMinutes,
  todayIso,
  toIsoDate,
} from "../dates";

const START_HOUR = 8;
const END_HOUR = 21;
const SLOT_MIN = 30;
const ROW_H = 30;
const ROWS = ((END_HOUR - START_HOUR) * 60) / SLOT_MIN;
const DAY_START = START_HOUR * 60;

type Placed = { appt: Appointment; start: number; end: number; lane: number; lanes: number };

function layoutDay(appts: Appointment[]): Placed[] {
  const items: Placed[] = appts
    .map((a) => {
      const start = timeToMinutes(appointmentTime(a));
      return { appt: a, start, end: start + a.duration_min, lane: 0, lanes: 1 };
    })
    .sort((a, b) => a.start - b.start);

  let cluster: Placed[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    const lanes = laneEnds.length || 1;
    cluster.forEach((c) => (c.lanes = lanes));
    cluster = [];
    laneEnds = [];
    clusterEnd = -1;
  };

  for (const it of items) {
    if (cluster.length > 0 && it.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= it.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(it.end);
    } else {
      laneEnds[lane] = it.end;
    }
    it.lane = lane;
    cluster.push(it);
    clusterEnd = Math.max(clusterEnd, it.end);
  }
  flush();
  return items;
}

function nextHalfHour(): string {
  const now = new Date();
  const minutes = Math.ceil((now.getHours() * 60 + now.getMinutes()) / SLOT_MIN) * SLOT_MIN;
  return minutesToTime(Math.min(Math.max(minutes, DAY_START), END_HOUR * 60 - SLOT_MIN));
}

export default function AgendaPage() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);

  const load = useCallback(() => {
    listAppointments(toIsoDate(weekStart), toIsoDate(addDays(weekStart, 7))).then(setAppointments);
  }, [weekStart]);

  useEffect(load, [load]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const today = todayIso();

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const a of appointments) map.set(appointmentDate(a), [...(map.get(appointmentDate(a)) ?? []), a]);
    return map;
  }, [appointments]);

  function handleDayClick(e: MouseEvent<HTMLDivElement>, day: Date) {
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.max(0, Math.min(ROWS - 1, Math.floor((e.clientY - rect.top) / ROW_H)));
    setDraft({
      patient_id: null,
      date: toIsoDate(day),
      time: minutesToTime(DAY_START + slot * SLOT_MIN),
      duration_min: 30,
      notes: "",
    });
  }

  const weekCount = appointments.length;

  return (
    <section>
      <div className="page-header">
        <div>
          <h1>Agenda</h1>
          <p className="subtitle">
            {formatWeekRange(weekStart)} · {weekCount === 0 ? "sin citas" : weekCount === 1 ? "1 cita" : `${weekCount} citas`}
          </p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={() => setWeekStart((w) => addDays(w, -7))}>
            ← Semana anterior
          </button>
          <button className="btn btn-secondary" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            Hoy
          </button>
          <button className="btn btn-secondary" onClick={() => setWeekStart((w) => addDays(w, 7))}>
            Semana siguiente →
          </button>
          <button
            className="btn btn-primary"
            onClick={() =>
              setDraft({ patient_id: null, date: today, time: nextHalfHour(), duration_min: 30, notes: "" })
            }
          >
            ➕ Nueva cita
          </button>
        </div>
      </div>

      <p className="hint">Pulsa en un hueco libre para crear una cita a esa hora, o en una cita para verla o cambiarla.</p>

      <div className="agenda">
        <div className="agenda-grid agenda-head">
          <div />
          {days.map((d) => {
            const iso = toIsoDate(d);
            return (
              <div key={iso} className={iso === today ? "agenda-day-head today" : "agenda-day-head"}>
                <span>{formatWeekday(d)}</span>
                <strong>{d.getDate()}</strong>
              </div>
            );
          })}
        </div>

        <div className="agenda-scroll">
          <div className="agenda-grid" style={{ height: ROWS * ROW_H }}>
            <div className="agenda-times">
              {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => (
                <span key={i} style={{ top: (i * 60 * ROW_H) / SLOT_MIN }}>
                  {minutesToTime((START_HOUR + i) * 60)}
                </span>
              ))}
            </div>
            {days.map((d) => {
              const iso = toIsoDate(d);
              return (
                <div
                  key={iso}
                  className={iso === today ? "agenda-day today" : "agenda-day"}
                  style={{ "--row": `${ROW_H}px` } as CSSProperties}
                  onClick={(e) => handleDayClick(e, d)}
                >
                  {layoutDay(byDay.get(iso) ?? []).map(({ appt, start, lane, lanes }) => {
                    const top = Math.min(Math.max(0, ((start - DAY_START) / SLOT_MIN) * ROW_H), (ROWS - 1) * ROW_H);
                    const height = Math.max(ROW_H - 2, (appt.duration_min / SLOT_MIN) * ROW_H - 3);
                    return (
                      <button
                        key={appt.id}
                        className="agenda-appt"
                        style={{
                          top,
                          height,
                          left: `calc(${(lane * 100) / lanes}% + 3px)`,
                          width: `calc(${100 / lanes}% - 6px)`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDraft(draftFromAppointment(appt));
                        }}
                        title={`${appointmentTime(appt)} · ${appt.first_name} ${appt.last_name}`}
                      >
                        <span className="agenda-appt-time">{appointmentTime(appt)}</span>
                        <span className="agenda-appt-name">
                          {appt.first_name} {appt.last_name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AppointmentDialog
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={(date) => {
          setDraft(null);
          if (date) setWeekStart(startOfWeek(parseIsoDate(date)));
          else load();
        }}
      />
    </section>
  );
}
