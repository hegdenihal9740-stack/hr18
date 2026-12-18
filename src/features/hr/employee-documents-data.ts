export const employeeDocumentCategories = ["Appointment letter", "Employment agreement"] as const;

export type EmployeeDocumentCategory = (typeof employeeDocumentCategories)[number];

export type EmployeeDocument = {
  id: string;
  employeeId: string;
  category: EmployeeDocumentCategory;
  fileName: string;
  file: File;
  addedAt: string;
};
