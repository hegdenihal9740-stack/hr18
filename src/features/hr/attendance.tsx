import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Table2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useHR } from "./context";
import { useEmployees } from "./db";

const formatLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const localToday = () => formatLocalDate(new Date());

const shiftDate = (day: string, amount: number) => {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + amount);
  return formatLocalDate(date);
};

const formatDisplayDate = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const formatMonthLabel = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString("en", {
    month: "long",
    year: "numeric",
  });

const shiftMonth = (month: string, amount: number) => {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() + amount);
  return formatLocalDate(date).slice(0, 7);
};

const daysInMonth = (month: string) => {
  const [year = 0, monthNumber = 0] = month.split("-").map(Number);
  if (year < 1 || monthNumber < 1 || monthNumber > 12) return [];
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, index) =>
    formatLocalDate(new Date(year, monthNumber - 1, index + 1)),
  );
};

const attendanceDurationHours = (checkIn: string, checkOut: string) => {
  const toMinutes = (time: string) => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(time);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
  };
  const start = toMinutes(checkIn);
  const end = toMinutes(checkOut);
  if (start === null || end === null || end <= start) return null;
  return (end - start) / 60;
};

export function AttendancePage() {
  const { data: employees = [] } = useEmployees();
  const { attendance, leaveRequests } = useHR();
  const day = localToday();
  const [logDay, setLogDay] = useState(day);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState("");
  const [attendanceMonth, setAttendanceMonth] = useState(day.slice(0, 7));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(day);
  const [attendanceView, setAttendanceView] = useState<"calendar" | "daywise">("calendar");
  const canonicalEmployeeId = (id: string) => {
    const fixtureNumber = id.match(/^demo-(\d+)$/)?.[1];
    if (fixtureNumber) return `EMP${fixtureNumber.padStart(3, "0")}`;
    const employee = employees.find((item) => item.id === id);
    return employee?.code ?? id;
  };
  const attendanceRows = employees
    .map((employee) => ({
      employee,
      record: attendance.find(
        (record) =>
          record.date === logDay &&
          canonicalEmployeeId(record.employeeId) === canonicalEmployeeId(employee.id),
      ),
    }))
    .sort((a, b) => a.employee.name.localeCompare(b.employee.name));
  const monthlyRows = selectedEmployeeId
    ? daysInMonth(attendanceMonth).map((date) => {
        const record = attendance.find(
          (item) =>
            item.date === date && canonicalEmployeeId(item.employeeId) === selectedEmployeeId,
        );
        const approvedLeave = leaveRequests.some(
          (request) =>
            request.status === "Approved" &&
            canonicalEmployeeId(request.employeeId) === selectedEmployeeId &&
            request.startDate <= date &&
            request.endDate >= date,
        );
        const weekday = new Date(`${date}T12:00:00`).getDay();
        const duration =
          record?.checkIn && record.checkOut
            ? attendanceDurationHours(record.checkIn, record.checkOut)
            : null;
        const status =
          weekday === 0
            ? "Weekend"
            : record?.checkIn && record.checkOut
              ? duration !== null && duration < 4
                ? "Half day"
                : "Present"
              : record?.checkIn
                ? date === day
                  ? "In progress"
                  : "Incomplete"
                : approvedLeave
                  ? "Approved leave"
                  : date > day
                    ? "Upcoming"
                    : date === day
                      ? "Not recorded"
                      : "Absent";
        return { date, record, status };
      })
    : [];
  const summaryStatuses = [
    "Present",
    "Half day",
    "Absent",
    "Approved leave",
    "Not recorded",
    "In progress",
  ];
  const monthlySummary = summaryStatuses.map((status) => ({
    status,
    count: monthlyRows.filter((row) => row.status === status).length,
  }));
  const calendarOffset = selectedEmployeeId
    ? new Date(`${attendanceMonth}-01T12:00:00`).getDay()
    : 0;
  const calendarCells = [...Array.from({ length: calendarOffset }, () => null), ...monthlyRows];
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);
  const selectedCalendarRow = monthlyRows.find((row) => row.date === selectedCalendarDate);

  function changeAttendanceMonth(amount: number) {
    const nextMonth = shiftMonth(attendanceMonth, amount);
    setAttendanceMonth(nextMonth);
    setSelectedCalendarDate(`${nextMonth}-01`);
  }

  return (
    <section className="attendance-page">
      <div className="employee-intro">
        <div>
          <span className="ats-eyebrow">DAILY TIMEKEEPING</span>
          <h2>Attendance</h2>
          <p>{formatDisplayDate(day)}</p>
        </div>
      </div>
      <div className="hr-panel attendance-list">
        <div className="time-off-section-heading attendance-list-heading">
          <div>
            <h3>Attendance log</h3>
            <p>
              {formatDisplayDate(logDay)} · Recent dates include sample data. Changes stay in this
              browser session.
            </p>
          </div>
          <div className="attendance-list-actions">
            <span>{attendanceRows.length} people</span>
            <div
              className="attendance-date-controls"
              role="group"
              aria-label="Attendance log date controls"
            >
              <Button
                type="button"
                variant={logDay === day ? "outline" : "default"}
                className="attendance-today-button"
                onClick={() => setLogDay(day)}
              >
                <CalendarDays aria-hidden="true" />
                Today
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="attendance-date-arrow"
                aria-label="Previous attendance day"
                onClick={() => setLogDay((current) => shiftDate(current, -1))}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="attendance-date-arrow"
                aria-label="Next attendance day"
                disabled={logDay >= day}
                onClick={() => setLogDay((current) => shiftDate(current, 1))}
              >
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
        <div className="hr-table-scroll">
          <table className="hr-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Date</th>
                <th>Check in</th>
                <th>Check out</th>
                <th>Day status</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRows.map(({ employee, record }) => (
                <tr key={employee.id}>
                  <td>
                    <button
                      type="button"
                      className="attendance-employee-link"
                      aria-label={`View monthly attendance for ${employee.name}`}
                      onClick={() => {
                        setSelectedEmployeeId(canonicalEmployeeId(employee.id));
                        setSelectedEmployeeName(employee.name);
                        setAttendanceMonth(logDay.slice(0, 7));
                        setSelectedCalendarDate(logDay);
                        setAttendanceView("calendar");
                      }}
                    >
                      {employee.name}
                    </button>
                  </td>
                  <td>{logDay}</td>
                  <td>{record?.checkIn ?? "—"}</td>
                  <td>{record?.checkOut ?? "—"}</td>
                  <td>
                    <span className="hr-status">
                      {record?.checkOut
                        ? "Complete"
                        : record?.checkIn
                          ? "In progress"
                          : "Not recorded"}
                    </span>
                  </td>
                </tr>
              ))}
              {!attendanceRows.length && (
                <tr>
                  <td className="hr-empty" colSpan={5}>
                    No attendance has been recorded today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Dialog
        open={Boolean(selectedEmployeeId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedEmployeeId(null);
            setSelectedEmployeeName("");
          }
        }}
      >
        <DialogContent className="attendance-month-dialog">
          <DialogHeader>
            <DialogTitle>{selectedEmployeeName} attendance</DialogTitle>
            <DialogDescription>
              Review monthly attendance and daily check-in/check-out times. Logged shifts under four
              hours count as half-days.
            </DialogDescription>
          </DialogHeader>
          <div className="attendance-month-controls">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Previous attendance month"
              onClick={() => changeAttendanceMonth(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <strong>{formatMonthLabel(attendanceMonth)}</strong>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Next attendance month"
              disabled={attendanceMonth >= day.slice(0, 7)}
              onClick={() => changeAttendanceMonth(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <div className="attendance-month-view-controls">
            <Button
              type="button"
              variant="outline"
              aria-pressed={attendanceView === "daywise"}
              onClick={() =>
                setAttendanceView((current) => (current === "calendar" ? "daywise" : "calendar"))
              }
            >
              {attendanceView === "calendar" ? (
                <Table2 aria-hidden="true" />
              ) : (
                <CalendarDays aria-hidden="true" />
              )}
              {attendanceView === "calendar" ? "Day-wise check-in / check-out" : "Back to calendar"}
            </Button>
          </div>
          <div
            className="attendance-month-summary"
            role="group"
            aria-label="Monthly attendance summary"
          >
            {monthlySummary.map(({ status, count }) => (
              <div
                className={`attendance-month-stat attendance-month-stat-${status
                  .toLowerCase()
                  .replaceAll(" ", "-")}`}
                key={status}
              >
                <strong>{count}</strong>
                <span>{status}</span>
              </div>
            ))}
          </div>
          {attendanceView === "calendar" ? (
            <>
              <div
                className="attendance-calendar"
                aria-label={`${formatMonthLabel(attendanceMonth)} attendance calendar`}
              >
                <div
                  className="attendance-calendar-grid attendance-calendar-weekdays"
                  aria-hidden="true"
                >
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => (
                    <span key={weekday}>{weekday}</span>
                  ))}
                </div>
                <div className="attendance-calendar-grid">
                  {calendarCells.map((row, index) =>
                    row ? (
                      <button
                        type="button"
                        key={row.date}
                        className={`attendance-calendar-day attendance-calendar-day-${row.status
                          .toLowerCase()
                          .replaceAll(
                            " ",
                            "-",
                          )}${selectedCalendarDate === row.date ? " attendance-calendar-day-selected" : ""}`}
                        aria-label={`${formatDisplayDate(row.date)}: ${row.status}`}
                        aria-pressed={selectedCalendarDate === row.date}
                        onClick={() => setSelectedCalendarDate(row.date)}
                      >
                        <span className="attendance-calendar-date">
                          {Number(row.date.slice(-2))}
                        </span>
                        <span className="attendance-calendar-status">{row.status}</span>
                      </button>
                    ) : (
                      <span
                        className="attendance-calendar-day attendance-calendar-day-empty"
                        key={`empty-${index}`}
                        aria-hidden="true"
                      />
                    ),
                  )}
                </div>
              </div>
              <div className="attendance-calendar-legend" aria-label="Attendance status legend">
                {[
                  ["present", "Present"],
                  ["half-day", "Half day"],
                  ["absent", "Absent"],
                  ["approved-leave", "Approved leave"],
                  ["not-recorded", "Not recorded"],
                ].map(([tone, label]) => (
                  <span className="attendance-calendar-legend-item" key={tone}>
                    <span
                      className={`attendance-calendar-legend-dot attendance-calendar-legend-${tone}`}
                    />
                    {label}
                  </span>
                ))}
              </div>
              {selectedCalendarRow && (
                <div className="attendance-calendar-detail" aria-live="polite">
                  <strong>{formatDisplayDate(selectedCalendarRow.date)}</strong>
                  <span
                    className={`attendance-calendar-detail-status attendance-calendar-day-${selectedCalendarRow.status
                      .toLowerCase()
                      .replaceAll(" ", "-")}`}
                  >
                    {selectedCalendarRow.status}
                  </span>
                  {selectedCalendarRow.record?.checkIn && (
                    <span>
                      Check in {selectedCalendarRow.record.checkIn}
                      {selectedCalendarRow.record.checkOut
                        ? ` · Check out ${selectedCalendarRow.record.checkOut}`
                        : ""}
                    </span>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="hr-table-scroll attendance-daywise-table">
              <table className="hr-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Check in</th>
                    <th>Check out</th>
                    <th>Day status</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyRows.map(({ date, record, status }) => (
                    <tr key={date}>
                      <td>{formatDisplayDate(date)}</td>
                      <td>{record?.checkIn ?? "—"}</td>
                      <td>{record?.checkOut ?? "—"}</td>
                      <td>
                        <span
                          className={`attendance-daywise-status attendance-daywise-status-${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
