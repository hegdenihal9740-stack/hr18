import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { exportExcel, exportPdf } from "./export";

export function ExportButtons({
  name,
  title,
  headers,
  rows,
}: {
  name: string;
  title: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  return (
    <div className="hr-export" role="group" aria-label={`Export ${title}`}>
      <Download size={15} aria-hidden="true" />
      <Button size="sm" variant="outline" onClick={() => exportExcel(name, headers, rows)}>
        Excel
      </Button>
      <Button size="sm" variant="outline" onClick={() => exportPdf(title, headers, rows)}>
        PDF
      </Button>
    </div>
  );
}
