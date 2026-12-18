import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Plus,
  Users,
  BriefcaseBusiness,
  MessageSquare,
  MessageCircle,
  Mail,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useHR } from "./context";
import {
  blankCandidate,
  stages,
  canConvert,
  candidateEmployee,
  type Candidate,
  type Stage,
} from "./recruitment-data";
import { CandidateProfile } from "./candidate-profile";

export function RecruitmentBoard({
  onCreateJob,
  visibleStages = stages,
  showOverview = true,
}: {
  onCreateJob?: () => void;
  visibleStages?: Stage[];
  showOverview?: boolean;
}) {
  const {
    candidates,
    setCandidates,
    jobs,
    sessionEmployees,
    setSessionEmployees,
    employeeCredentials,
    setEmployeeCredentials,
    logActivity,
  } = useHR();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState<Candidate | null>(null);
  const [pendingMove, setPendingMove] = useState<{
    candidateId: string;
    candidateName: string;
    from: Stage;
    to: Stage;
  } | null>(null);
  const [pendingHire, setPendingHire] = useState<Candidate | null>(null);
  const [interviewDate, setInterviewDate] = useState("");
  const [interviewTime, setInterviewTime] = useState("");
  const visibleCandidates = candidates.filter((candidate) =>
    visibleStages.includes(candidate.stage),
  );
  const active = candidates.filter((c) => !["Hired", "Rejected"].includes(c.stage));
  const profile = candidates.find((c) => c.id === selected);
  const openJobs = jobs.filter((j) => j.status !== "Closed");
  function hire(candidate: Candidate) {
    if (!canConvert(candidate) || sessionEmployees.some((e) => e.id === `ats-${candidate.id}`))
      return;
    const job = jobs.find((j) => j.id === candidate.jobId);
    if (!job) return;
    const employee = candidateEmployee(
      candidate,
      job.title,
      job.department,
      new Date().toISOString().slice(0, 10),
    );
    setSessionEmployees((old) =>
      old.some((e) => e.id === employee.id) ? old : [...old, employee],
    );
    const temporaryPassword = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    setEmployeeCredentials((current) =>
      current.some((credential) => credential.employeeId === employee.id)
        ? current
        : [...current, { employeeId: employee.id, password: temporaryPassword }],
    );
    setCandidates((old) =>
      old.map((c) =>
        c.id === candidate.id ? { ...candidate, stage: "Hired", employeeId: employee.id } : c,
      ),
    );
    toast.success(`${candidate.name} hired. Session credentials were generated.`);
    logActivity("Converted candidate to employee", `${candidate.name} · ${job.title}`);
  }
  function confirmHire() {
    if (!pendingHire) return;
    if (!canConvert(pendingHire)) {
      toast.error("This candidate is no longer eligible to be hired.");
      setPendingHire(null);
      return;
    }
    hire(pendingHire);
    setPendingHire(null);
  }
  function requestMove(candidate: Candidate) {
    const next = stages[stages.indexOf(candidate.stage) + 1];
    if (!next || next === "Hired" || next === "Rejected" || candidate.employeeId) return;
    const [date = "", time = ""] = next === "Interview" ? candidate.interview.split("T") : [];
    setInterviewDate(date);
    setInterviewTime(time);
    setPendingMove({
      candidateId: candidate.id,
      candidateName: candidate.name,
      from: candidate.stage,
      to: next,
    });
  }
  function confirmMove() {
    if (!pendingMove) return;
    if (pendingMove.to === "Interview" && (!interviewDate || !interviewTime)) {
      toast.error("Choose an interview date and time before moving the candidate.");
      return;
    }
    const candidate = candidates.find((item) => item.id === pendingMove.candidateId);
    if (!candidate || candidate.stage !== pendingMove.from || candidate.employeeId) {
      toast.error("The candidate stage changed. Review the current stage before moving them.");
      setPendingMove(null);
      return;
    }
    setCandidates((old) =>
      old.map((item) =>
        item.id === pendingMove.candidateId
          ? {
              ...item,
              stage: pendingMove.to,
              interview:
                pendingMove.to === "Interview"
                  ? `${interviewDate}T${interviewTime}`
                  : item.interview,
            }
          : item,
      ),
    );
    logActivity("Moved candidate", `${candidate.name} → ${pendingMove.to}`);
    toast.success(`${candidate.name} moved to ${pendingMove.to}.`);
    setPendingMove(null);
    setInterviewDate("");
    setInterviewTime("");
  }
  function add(event: FormEvent) {
    event.preventDefault();
    if (
      !creating ||
      !creating.name.trim() ||
      !creating.email.trim() ||
      !openJobs.some((j) => j.id === creating.jobId)
    )
      return;
    const candidate = {
      ...creating,
      name: creating.name.trim(),
      id: crypto.randomUUID(),
      applied: new Date().toISOString().slice(0, 10),
    };
    setCandidates((old) => [...old, candidate]);
    setCreating(null);
    setSelected(candidate.id);
  }
  const card = (candidate: Candidate) => {
    const nextStage = stages[stages.indexOf(candidate.stage) + 1];
    const jobTitle = jobs.find((job) => job.id === candidate.jobId)?.title ?? "the role";
    const interviewInvite = candidate.interview
      ? `Hi ${candidate.name}, your interview for ${jobTitle} is scheduled for ${candidate.interview.replace("T", " at ")}.`
      : "";
    const whatsappNumber = candidate.phone.replace(/\D/g, "");
    const whatsappHref =
      whatsappNumber && interviewInvite
        ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(interviewInvite)}`
        : "";
    const emailHref = candidate.interview
      ? `mailto:${candidate.email}?subject=${encodeURIComponent(`Interview invitation: ${jobTitle}`)}&body=${encodeURIComponent(interviewInvite)}`
      : "";
    return (
      <article className="ats-card" key={candidate.id}>
        <Button
          variant="ghost"
          className="ats-card-open"
          onClick={() => setSelected(candidate.id)}
          aria-label={`Open ${candidate.name}`}
        >
          <span className="ats-avatar" aria-hidden="true">
            {candidate.name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")}
          </span>
          <span className="ats-person">
            <strong>{candidate.name}</strong>
            <span>{jobs.find((j) => j.id === candidate.jobId)?.title ?? "Unassigned"}</span>
          </span>
        </Button>
        <div className="ats-card-meta">
          <span>{candidate.experience} years experience</span>
          <span title="Interview notes">
            <MessageSquare size={12} />
            {candidate.notes.length}
          </span>
        </div>
        {candidate.interview && (
          <p className="ats-card-date">Interview · {candidate.interview.replace("T", " · ")}</p>
        )}
        <div className="ats-card-footer">
          <span>{jobs.find((j) => j.id === candidate.jobId)?.department}</span>
          {nextStage && nextStage !== "Hired" && nextStage !== "Rejected" && (
            <Button
              variant="outline"
              className="ats-advance-button"
              title={`Move ${candidate.name} to ${nextStage}`}
              aria-label={`Move ${candidate.name} to ${nextStage}`}
              onClick={() => requestMove(candidate)}
            >
              Move to {nextStage} <ArrowRight size={14} />
            </Button>
          )}
          {candidate.stage === "Offer" && !candidate.employeeId && (
            <Button
              variant="outline"
              className="ats-advance-button"
              title={
                canConvert(candidate)
                  ? `Hire ${candidate.name}`
                  : `Offer must be accepted before hiring ${candidate.name}`
              }
              aria-label={`Hire ${candidate.name}`}
              disabled={!canConvert(candidate)}
              onClick={() => setPendingHire(candidate)}
            >
              Move to Hired <ArrowRight size={14} />
            </Button>
          )}
          {candidate.stage === "Hired" && <span className="hr-status">Employee</span>}
        </div>
        {candidate.stage === "Interview" && candidate.interview && (
          <div className="ats-card-contact">
            {whatsappHref ? (
              <a
                className="ats-contact-link"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open WhatsApp interview invite for ${candidate.name}`}
                title="Open WhatsApp with a prefilled interview invite"
              >
                <MessageCircle size={16} />
              </a>
            ) : (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                disabled
                aria-label={`WhatsApp interview invite unavailable for ${candidate.name}`}
                title="Add the candidate's phone number in their profile to enable WhatsApp"
              >
                <MessageCircle size={16} />
              </Button>
            )}
            <a
              className="ats-contact-link"
              href={emailHref}
              aria-label={`Open email interview invite for ${candidate.name}`}
              title="Open email with a prefilled interview invite"
            >
              <Mail size={16} />
            </a>
          </div>
        )}
      </article>
    );
  };
  return (
    <section>
      {showOverview && (
        <>
          <div className="ats-heading">
            <div>
              <span className="ats-eyebrow">TALENT ACQUISITION</span>
              <h2>Recruitment pipeline</h2>
            </div>
          </div>
          {onCreateJob && (
            <div className="flex justify-end">
              <Button
                size="icon"
                className="hr-add"
                title="Create job requirement"
                aria-label="Create job requirement"
                onClick={onCreateJob}
              >
                <Plus />
              </Button>
            </div>
          )}
          <div className="ats-metrics">
            <div>
              <BriefcaseBusiness size={18} />
              <strong>{openJobs.length}</strong>
              <span>Open positions</span>
            </div>
            <div>
              <Users size={18} />
              <strong>{active.length}</strong>
              <span>Active candidates</span>
            </div>
            <div>
              <MessageSquare size={18} />
              <strong>{candidates.filter((c) => c.stage === "Interview").length}</strong>
              <span>In interview</span>
            </div>
            <div>
              <UserPlus size={18} />
              <strong>{candidates.filter((c) => c.stage === "Hired").length}</strong>
              <span>Hired</span>
            </div>
          </div>
        </>
      )}
      <div
        className={`ats-board${visibleStages.length === 1 ? " ats-board-single" : ""}`}
        aria-label="Recruitment board"
      >
        {visibleStages.map((stage) => (
          <section
            key={stage}
            className={`ats-column ats-${stage.toLowerCase()}`}
            aria-label={`${stage} candidates`}
          >
            <header>
              <span className="ats-stage-dot" />
              <h3>{stage}</h3>
              <span className="ats-count">
                {visibleCandidates.filter((c) => c.stage === stage).length}
              </span>
            </header>
            <div className="ats-column-body">
              {visibleCandidates.filter((c) => c.stage === stage).map(card)}
              {!visibleCandidates.some((c) => c.stage === stage) && (
                <p className="ats-column-empty">No candidates</p>
              )}
            </div>
          </section>
        ))}
      </div>
      {profile && (
        <CandidateProfile
          key={profile.id}
          candidate={profile}
          onClose={() => setSelected(null)}
          onHire={setPendingHire}
        />
      )}
      <AlertDialog
        open={pendingHire !== null}
        onOpenChange={(open) => {
          if (!open) setPendingHire(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hire {pendingHire?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will add {pendingHire?.name} to Employees for this session and mark the candidate
              as Hired.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmHire}>Confirm hire</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog
        open={!!pendingMove}
        onOpenChange={(open) => {
          if (!open) {
            setPendingMove(null);
            setInterviewDate("");
            setInterviewTime("");
          }
        }}
      >
        <DialogContent className="ats-move-confirm">
          <DialogHeader>
            <DialogTitle>
              {pendingMove?.to === "Interview"
                ? "Schedule candidate interview"
                : "Confirm candidate stage change"}
            </DialogTitle>
            <DialogDescription>
              {pendingMove &&
                `Move ${pendingMove.candidateName} from ${pendingMove.from} to ${pendingMove.to}?`}
            </DialogDescription>
          </DialogHeader>
          {pendingMove?.to === "Interview" && (
            <div className="hr-form-grid">
              <div className="hr-field">
                <label htmlFor="candidate-interview-date">Interview date</label>
                <input
                  autoFocus
                  id="candidate-interview-date"
                  type="date"
                  required
                  value={interviewDate}
                  onChange={(event) => setInterviewDate(event.target.value)}
                />
              </div>
              <div className="hr-field">
                <label htmlFor="candidate-interview-time">Interview time</label>
                <input
                  id="candidate-interview-time"
                  type="time"
                  required
                  value={interviewTime}
                  onChange={(event) => setInterviewTime(event.target.value)}
                />
              </div>
            </div>
          )}
          <div className="hr-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPendingMove(null);
                setInterviewDate("");
                setInterviewTime("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={pendingMove?.to === "Interview" && (!interviewDate || !interviewTime)}
              onClick={confirmMove}
            >
              Confirm move to {pendingMove?.to}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!creating}
        onOpenChange={(open) => {
          if (!open) setCreating(null);
        }}
      >
        <DialogContent className="ats-create">
          <DialogHeader>
            <DialogTitle>New candidate</DialogTitle>
            <DialogDescription>Application details</DialogDescription>
          </DialogHeader>
          {creating && (
            <form onSubmit={add}>
              <div className="hr-form-grid">
                {(["name", "email", "phone"] as const).map((key) => (
                  <div className="hr-field" key={key}>
                    <label htmlFor={`new-${key}`}>
                      {{ name: "Full name", email: "Email", phone: "Phone" }[key]}
                    </label>
                    <input
                      id={`new-${key}`}
                      required={key !== "phone"}
                      type={key === "email" ? "email" : "text"}
                      value={creating[key]}
                      onChange={(e) => setCreating({ ...creating, [key]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="hr-field">
                  <label htmlFor="new-job">Job opening</label>
                  <select
                    id="new-job"
                    value={creating.jobId}
                    onChange={(e) => setCreating({ ...creating, jobId: Number(e.target.value) })}
                  >
                    {openJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="hr-field">
                  <label htmlFor="new-experience">Experience (years)</label>
                  <input
                    id="new-experience"
                    type="number"
                    min="0"
                    step="0.5"
                    value={creating.experience}
                    onChange={(e) =>
                      setCreating({ ...creating, experience: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="hr-field">
                  <label htmlFor="new-stage">Initial stage</label>
                  <select
                    id="new-stage"
                    value={creating.stage}
                    onChange={(e) => setCreating({ ...creating, stage: e.target.value as Stage })}
                  >
                    {stages
                      .filter((s) => s !== "Hired" && s !== "Rejected")
                      .map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="hr-actions">
                <Button type="button" variant="outline" onClick={() => setCreating(null)}>
                  Cancel
                </Button>
                <Button type="submit">Add Candidate</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
