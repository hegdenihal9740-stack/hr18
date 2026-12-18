import { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmployeeTable } from "./tables";
import { JobForm } from "./job-form";
import { RecruitmentBoard } from "./recruitment";

export function HiringPage() {
  const [tab, setTab] = useState("Recruitment");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All");
  const tabs = [
    { id: "Recruitment", label: "Hiring" },
    { id: "Hiring", label: "Recruitment" },
    { id: "Existing", label: "Current employees" },
  ];
  if (creating)
    return (
      <JobForm
        onDone={() => {
          setCreating(false);
          setTab("Existing");
        }}
      />
    );
  return (
    <section>
      <div className="hr-tabs" role="tablist" aria-label="Hiring views">
        {tabs.map(({ id, label }) => (
          <Button
            key={id}
            variant="ghost"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            id={`tab-${id}`}
            className={tab === id ? "hr-tab hr-tab-active" : "hr-tab"}
            onClick={() => setTab(id)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              const tabIds = tabs.map((item) => item.id);
              const next = tabIds[(tabIds.indexOf(tab) + (event.key === "ArrowRight" ? 1 : 2)) % 3];
              if (next) {
                setTab(next);
                document.getElementById(`tab-${next}`)?.focus();
              }
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "Recruitment" ? (
          <RecruitmentBoard onCreateJob={() => setCreating(true)} visibleStages={["Screening"]} />
        ) : (
          <>
            <div className="hr-section-heading">
              <h2>{tab === "Existing" ? "Current employees" : "Job Requirements"}</h2>
            </div>
            <div className="hr-filters">
              <div className="hr-search">
                <Search size={16} />
                <input
                  aria-label={tab === "Existing" ? "Search employees" : "Search job requirements"}
                  placeholder="Search…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                aria-label="Filter department"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {["All", "IT", "Marketing", "Finance", "HR", "Operations"].map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "All departments" : d}
                  </option>
                ))}
              </select>
            </div>
            {tab === "Existing" && <EmployeeTable search={search} department={department} />}
            {tab === "Hiring" && (
              <RecruitmentBoard
                visibleStages={["Interview", "Offer", "Hired", "Rejected"]}
                showOverview={false}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
