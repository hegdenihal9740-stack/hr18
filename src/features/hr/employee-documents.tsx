import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, Eye, FileText, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Employee } from "./db";
import { useHR } from "./context";
import {
  employeeDocumentCategories,
  type EmployeeDocument,
  type EmployeeDocumentCategory,
} from "./employee-documents-data";

type Props = {
  employee: Employee | null;
  onClose: () => void;
};

function EmployeeDocumentCategoryRow({
  employeeId,
  employeeName,
  category,
  onPreview,
}: {
  employeeId: string;
  employeeName: string;
  category: EmployeeDocumentCategory;
  onPreview: (document: EmployeeDocument | null) => void;
}) {
  const { employeeDocuments, setEmployeeDocuments } = useHR();
  const inputRef = useRef<HTMLInputElement>(null);
  const document = employeeDocuments.find(
    (item) => item.employeeId === employeeId && item.category === category,
  );

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Choose a PDF file.");
      event.currentTarget.value = "";
      return;
    }

    setEmployeeDocuments((current) => [
      ...current.filter((item) => item.employeeId !== employeeId || item.category !== category),
      {
        id: `${employeeId}-${category}`,
        employeeId,
        category,
        fileName: file.name,
        file,
        addedAt: new Date().toISOString(),
      },
    ]);
    onPreview(null);
    toast.success(`${category} added for this browser session.`);
    event.currentTarget.value = "";
  }

  return (
    <section className="employee-document-category">
      <div className="employee-document-category-info">
        <h3>{category}</h3>
        {document ? (
          <p>
            <FileText size={14} aria-hidden="true" />
            <span>{document.fileName}</span>
            <small>Added {new Date(document.addedAt).toLocaleDateString()}</small>
          </p>
        ) : (
          <p className="employee-document-empty">No document added yet.</p>
        )}
      </div>
      <input
        ref={inputRef}
        className="employee-document-file-input"
        type="file"
        accept="application/pdf,.pdf"
        aria-label={`Upload ${category} PDF for ${employeeName}`}
        onChange={upload}
      />
      <div className="employee-document-actions">
        {document && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`View ${category} for ${employeeName}`}
            onClick={() => onPreview(document)}
          >
            <Eye aria-hidden="true" />
            View
          </Button>
        )}
        <Button
          type="button"
          variant={document ? "ghost" : "outline"}
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          <Upload aria-hidden="true" />
          {document ? "Replace PDF" : "Upload PDF"}
        </Button>
      </div>
    </section>
  );
}

export function EmployeeDocumentsDialog({ employee, onClose }: Props) {
  const [previewDocument, setPreviewDocument] = useState<EmployeeDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!previewDocument) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(previewDocument.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [previewDocument]);

  return (
    <Dialog
      open={Boolean(employee)}
      onOpenChange={(open) => {
        if (!open) {
          setPreviewDocument(null);
          onClose();
        }
      }}
    >
      <DialogContent className="employee-documents-dialog">
        <DialogHeader>
          <DialogTitle>{employee?.name} documents</DialogTitle>
          <DialogDescription>
            Add or view appointment and employment agreement PDFs. Files are kept for this browser
            session only and are not saved to the HR system.
          </DialogDescription>
        </DialogHeader>
        <div className="employee-document-list">
          {employee &&
            employeeDocumentCategories.map((category) => (
              <EmployeeDocumentCategoryRow
                key={category}
                employeeId={employee.id}
                employeeName={employee.name}
                category={category}
                onPreview={setPreviewDocument}
              />
            ))}
        </div>
        {previewDocument && (
          <section className="employee-document-preview" aria-label="PDF preview">
            <div className="employee-document-preview-heading">
              <strong>{previewDocument.fileName}</strong>
              {previewUrl && (
                <Button asChild variant="outline" size="sm">
                  <a href={previewUrl} download={previewDocument.fileName}>
                    <Download aria-hidden="true" />
                    Download
                  </a>
                </Button>
              )}
            </div>
            {previewUrl ? (
              <iframe
                title={`Preview ${previewDocument.fileName}`}
                src={previewUrl}
                className="employee-document-preview-frame"
              />
            ) : (
              <p role="status">Preparing PDF preview…</p>
            )}
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}
