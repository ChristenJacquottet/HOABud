// Generates a small born-digital HOA rules PDF for local testing:
//   node scripts/make-sample-pdf.mjs ./magnolia-rules.pdf
import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs";
const pages = [
  ["MAGNOLIA CREEK HOMEOWNERS ASSOCIATION", "RULES AND REGULATIONS", "", "Article 1. Parking", "1.1 Trailers, boats, and recreational vehicles may not be parked in driveways or on", "streets for more than 48 consecutive hours. Owners may request a 7-day exception from", "the Board in writing.", "1.2 Commercial vehicles over 10,000 lbs are prohibited at all times."],
  ["Article 2. Pets", "2.1 Each lot may keep no more than three (3) household pets.", "2.2 Dogs must be leashed in all common areas. Owners must remove pet waste immediately.", "", "Article 3. Architectural Changes", "3.1 Exterior paint colors, fences, and sheds require written approval from the", "Architectural Review Committee (ARC) before work begins. The ARC responds within 30 days."],
  ["Article 4. Fines and Enforcement", "4.1 Before any fine is imposed, the Association must send written notice of the violation", "and give the owner 14 days to cure it and an opportunity for a hearing before the Board.", "4.2 Fines are $50 for a first violation and $100 for each repeat violation within 12 months,", "up to a maximum of $1,000 per violation.", "", "Adopted by the Board of Directors on March 3, 2024."]
];
const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
for (const lines of pages) {
  const page = doc.addPage([612, 792]);
  lines.forEach((line, i) => page.drawText(line, { x: 54, y: 730 - i * 20, size: 11, font }));
}
fs.writeFileSync(process.argv[2], await doc.save());
