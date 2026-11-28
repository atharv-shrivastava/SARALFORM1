const patterns = [
  {
    key: "applicant_name",
    confidence: 0.52,
    expression: /^(?:(?:applicant|candidate|student|full)\s*name|name\s+of\s+(?:applicant|candidate|student)|name)\s*[:\-]\s*(.{2,90})$/i
  },
  {
    key: "father_name",
    confidence: 0.62,
    expression: /^(?:father(?:'s)?|father s|guardian|parent)\s*name\s*[:\-]\s*(.{2,90})$/i
  },
  {
    key: "date_of_birth",
    confidence: 0.7,
    expression: /^(?:date\s*of\s*birth|dob|birth\s*date)\s*[:\-]\s*(\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})$/i
  },
  {
    key: "annual_income",
    confidence: 0.68,
    expression: /^(?:annual(?:\s+family)?\s+income|family\s+income|income)\s*[:\-]\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i
  },
  {
    key: "percentage",
    confidence: 0.65,
    expression: /^(?:(?:class\s*12|12th|aggregate|marks?)\s*)?percentage\s*[:\-]\s*(\d{1,3}(?:\.\d{1,2})?)\s*%?/i
  },
  {
    key: "bank_account_number",
    confidence: 0.62,