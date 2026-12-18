export type LeaveCategory = "Annual" | "Sick" | "Personal" | "Unpaid";
export type LeaveStatus = "Pending" | "Approved" | "Rejected";

export type TimeOffRequest = {
  id: string;
  employeeId: string;
  category: LeaveCategory;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  requestedAt: string;
};

export type AttendanceRecord = {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
};

export function workingDaysInclusive(startDate: string, endDate: string) {
  const parseDate = (value: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      month < 1 ||
      month > 12 ||
      day < 1 ||
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return date.getTime();
  };
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  if (start === null || end === null || end < start) return 0;

  let days = 0;
  for (let day = start; day <= end; day += 24 * 60 * 60 * 1000) {
    const weekday = new Date(day).getUTCDay();
    if (weekday !== 0 && weekday !== 6) days++;
  }
  return days;
}

export function requestsOverlap(
  first: Pick<TimeOffRequest, "startDate" | "endDate">,
  second: Pick<TimeOffRequest, "startDate" | "endDate">,
) {
  return first.startDate <= second.endDate && second.startDate <= first.endDate;
}

export function leaveBalancesFor(employeeId: string, requests: TimeOffRequest[]) {
  const allocation: Record<Exclude<LeaveCategory, "Unpaid">, number> = {
    Annual: 20,
    Sick: 10,
    Personal: 5,
  };
  const year = new Date().getFullYear();
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;
  const used = requests
    .filter(
      (request) =>
        request.employeeId === employeeId &&
        request.status === "Approved" &&
        request.category !== "Unpaid" &&
        request.startDate <= yearEnd &&
        request.endDate >= yearStart,
    )
    .reduce(
      (totals, request) => {
        if (request.category === "Unpaid") return totals;
        const startDate = request.startDate < yearStart ? yearStart : request.startDate;
        const endDate = request.endDate > yearEnd ? yearEnd : request.endDate;
        totals[request.category] += workingDaysInclusive(startDate, endDate);
        return totals;
      },
      { Annual: 0, Sick: 0, Personal: 0 },
    );

  return {
    Annual: { allocated: allocation.Annual, used: used.Annual },
    Sick: { allocated: allocation.Sick, used: used.Sick },
    Personal: { allocated: allocation.Personal, used: used.Personal },
  };
}

export function createDemoTimeOff(): TimeOffRequest[] {
  const year = new Date().getFullYear();
  return [
    {
      id: "leave-demo-approved",
      employeeId: "demo-3",
      category: "Annual",
      startDate: `${year}-01-12`,
      endDate: `${year}-01-14`,
      reason: "Family travel",
      status: "Approved",
      requestedAt: `${year - 1}-12-18T09:00:00.000Z`,
    },
    {
      id: "leave-demo-pending",
      employeeId: "demo-1",
      category: "Annual",
      startDate: `${year}-12-14`,
      endDate: `${year}-12-16`,
      reason: "Personal travel",
      status: "Pending",
      requestedAt: new Date().toISOString(),
    },
  ];
}

export function createDemoAttendance(): AttendanceRecord[] {
  const formatDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const today = new Date();
  const dates = [formatDate(today)];
  const previousDate = new Date(today);

  while (dates.length < 6) {
    previousDate.setDate(previousDate.getDate() - 1);
    if (previousDate.getDay() !== 0 && previousDate.getDay() !== 6) {
      dates.push(formatDate(previousDate));
    }
  }

  const sampleEmployees = [
    { employeeId: "demo-1", checkIn: "09:02", checkOut: "17:16" },
    { employeeId: "demo-2", checkIn: "09:14", checkOut: "17:42" },
    { employeeId: "demo-3", checkIn: "08:54", checkOut: "17:32" },
    { employeeId: "demo-4", checkIn: "09:07", checkOut: "17:26" },
    { employeeId: "demo-5", checkIn: "09:11", checkOut: "17:41" },
    { employeeId: "ats-c7", checkIn: "09:18", checkOut: "17:36" },
  ];

  return dates.flatMap((date, dateIndex) =>
    sampleEmployees
      .filter(({ employeeId }) => dateIndex !== 0 || employeeId !== "ats-c7")
      .map(({ employeeId, checkIn, checkOut }) => ({
        id: `attendance-${employeeId}-${date}`,
        employeeId,
        date,
        checkIn,
        checkOut:
          dateIndex === 0 && employeeId === "demo-1"
            ? null
            : dateIndex === 1 && employeeId === "demo-4"
              ? "12:00"
              : checkOut,
      })),
  );
}
