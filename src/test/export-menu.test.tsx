import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ExportButtons } from "@/features/hr/export-menu";

describe("ExportButtons", () => {
  it("offers Excel and PDF without CSV", () => {
    render(<ExportButtons name="employees" title="Employee list" headers={[]} rows={[]} />);

    expect(screen.queryByRole("button", { name: "CSV" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Excel" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "PDF" })).toBeInTheDocument();
  });
});
