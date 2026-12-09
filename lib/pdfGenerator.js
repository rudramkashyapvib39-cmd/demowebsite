// Pure Node.js PDF 1.4 generator for MotionX Lab Registration Confirmation Certificate.
// Produces a clean, valid PDF binary without external native dependencies.

function sanitizePdfText(str) {
  return String(str || "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(text, maxChars = 76) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + " " + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : ["-"];
}

export function buildRegistrationCertificatePdf(reg) {
  const commands = [];
  const push = (cmd) => commands.push(cmd);

  // Page border & header banner (595 x 842 A4)
  push("0.075 0.075 0.310 rg"); // Deep navy header
  push("36 720 523 86 re f");

  // Cyan accent bar
  push("0.000 0.780 0.920 rg");
  push("36 715 523 5 re f");

  // Outer frame
  push("0.820 0.840 0.960 RG 1.2 w");
  push("36 36 523 770 re S");

  // Header text
  push("BT /F2 20 Tf 1 1 1 rg 54 770 Td (MOTIONX LAB - VIT CHENNAI) Tj ET");
  push("BT /F1 11 Tf 0.65 0.95 1 rg 54 748 Td (BIOMECHANICS, MOTION ANALYSIS & HUMAN PERFORMANCE RESEARCH) Tj ET");
  push("BT /F2 12 Tf 1 1 1 rg 54 730 Td (REGISTRATION CONFIRMATION CERTIFICATE) Tj ET");

  let y = 684;

  const drawField = (label, value, boldVal = false) => {
    push(`BT /F2 10 Tf 0.23 0.18 0.60 rg 54 ${y} Td (${sanitizePdfText(label)}) Tj ET`);
    const font = boldVal ? "/F2" : "/F1";
    const lines = wrapText(value, 58);
    lines.forEach((ln, idx) => {
      push(`BT ${font} 11 Tf 0.08 0.08 0.25 rg 205 ${y - idx * 15} Td (${sanitizePdfText(ln)}) Tj ET`);
    });
    y -= Math.max(22, lines.length * 16 + 6);
  };

  const drawDivider = () => {
    push(`0.85 0.87 0.96 RG 0.8 w 54 ${y + 6} m 540 ${y + 6} l S`);
    y -= 14;
  };

  // Unique Registration ID highlight box
  push(`0.94 0.96 1.00 rg 54 ${y - 26} 486 40 re f`);
  push(`0.00 0.72 0.88 RG 1 w 54 ${y - 26} 486 40 re S`);
  push(`BT /F2 10 Tf 0.23 0.18 0.60 rg 68 ${y - 10} Td (UNIQUE REGISTRATION ID:) Tj ET`);
  push(`BT /F2 15 Tf 0.07 0.07 0.31 rg 230 ${y - 12} Td (${sanitizePdfText(reg.application_no)}) Tj ET`);
  y -= 52;

  drawField("Applicant Name", reg.name, true);
  drawField("Registered Email", reg.email);
  drawField("Phone Number", reg.phone);
  drawField("Address", reg.address);
  drawDivider();

  const amountStr = reg.amount_paise > 0 ? `INR ${(reg.amount_paise / 100).toLocaleString("en-IN")}.00` : "Free (INR 0.00)";
  drawField("Selected Service", reg.service_name, true);
  drawField("Service Charges", amountStr, true);
  drawField("Payment Status", String(reg.payment_status || reg.status).toUpperCase(), true);
  drawField("Payment Reference", reg.payment_id || (reg.amount_paise === 0 ? "FREE_REGISTRATION" : "PENDING"));
  drawField("Order Reference", reg.order_id || "-");
  drawDivider();

  drawField("Preferred Slot 1", reg.preferred_slot_1 || "To be assigned by lab");
  drawField("Preferred Slot 2", reg.preferred_slot_2 || "Not specified");
  drawField("Appointment Status", String(reg.appointment_status || "Awaiting Admin Review").toUpperCase());
  drawField("Confirmed Visit Date", reg.visit_date || "Pending administrator approval");
  if (reg.approved_by) {
    drawField("Reviewed By", `${reg.approved_by}${reg.approved_at ? ` (${reg.approved_at})` : ""}`);
  }
  drawDivider();

  drawField("Terms Version", `${reg.terms_version || "v1.0"} (Accepted ${reg.terms_accepted_at || reg.created_at})`);
  drawField("Issued Timestamp (UTC)", new Date().toISOString());

  // Footer note & verification block
  push("0.95 0.96 1.00 rg 54 68 486 72 re f");
  push("0.82 0.84 0.96 RG 0.8 w 54 68 486 72 re S");
  push("BT /F2 9.5 Tf 0.07 0.07 0.31 rg 68 122 Td (OFFICIAL CONFIRMATION NOTICE) Tj ET");
  push("BT /F1 8.5 Tf 0.20 0.22 0.42 rg 68 106 Td (Please present this Registration Certificate and valid institutional/government ID at the) Tj ET");
  push("BT /F1 8.5 Tf 0.20 0.22 0.42 rg 68 93 Td (MotionX Lab reception, VIT Chennai. Appointment slots are subject to admin confirmation.) Tj ET");
  push("BT /F1 8.5 Tf 0.20 0.22 0.42 rg 68 78 Td (Generated securely by MotionX Lab Server. No sensitive payment credentials are stored.) Tj ET");

  const streamBody = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj",
    "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj",
    `6 0 obj << /Length ${Buffer.byteLength(streamBody, "latin1")} >> stream\n${streamBody}\nendstream endobj`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += obj + "\n";
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
}
