import type { CandidateFact, DocumentCategory, PortalField, ReviewRow, StoredDocument } from "./types";

const aliases: Record<string, string[]> = {
  applicant_name: ["applicant name", "applicants name", "name of applicant", "candidate name", "student name", "full name", "name"],
  father_name: ["father name", "fathers name", "name of father", "guardian name", "name of guardian", "parent name"],
  date_of_birth: ["date of birth", "dob", "birth date"],
  annual_income: ["annual family income", "family income", "annual income", "income"],
  percentage: ["class 12 percentage", "12th percentage", "aggregate percentage", "marks percentage", "percentage"],
  bank_account_number: ["bank account number", "account number", "a c number"],
  ifsc_code: ["ifsc code", "ifsc"]
};

const orderedAliases = Object.entries(aliases)
  .flatMap(([key, names]) => names.map((name) => ({ key, name })))
  .sort((a, b) => b.name.length - a.name.length);

export function canonicalFieldKey(field: PortalField): string | null {
  const haystack = [field.label, field.name, field.placeholder].filter(Boolean).join(" ").toLowerCase();
  const normalized = haystack
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const alias of orderedAliases) {
    if (alias.name === "name") {
      if (normalized === "name") return alias.key;
    } else if (normalized === alias.name || normalized.includes(alias.name)) {
      return alias.key;
    }
  }
  return null;
}

export function categoryForKey(key: string | null): DocumentCategory | null {
  if (!key) return null;
  if (["applicant_name", "father_name", "date_of_birth"].includes(key)) return "identity";
  if (key === "annual_income") return "income";
  if (key === "percentage") return "education";
  if (["bank_account_number", "ifsc_code"].includes(key)) return "bank";
  return null;
}

export function retrieveRelevantDocuments(fields: PortalField[], documents: StoredDocument[]): StoredDocument[] {
  const categories = new Set<DocumentCategory>();
  fields.forEach((field) => {
    const category = categoryForKey(canonicalFieldKey(field));
    if (category) categories.add(category);
  });
  return documents.filter((document) => categories.has(document.category));
}

export function createReviewRows(
  fields: PortalField[],