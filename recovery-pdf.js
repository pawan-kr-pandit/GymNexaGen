// A single ASCII page with standard PDF fonts. No codes go to an external service.
export function downloadCodes(codes, generated) {
  const stamp = new Date(generated)
    .toISOString()
    .slice(0, 19)
    .replace("T", " ");
  const line = (x, y, font, size, value) =>
    "BT /" +
    font +
    " " +
    size +
    " Tf " +
    x +
    " " +
    y +
    " Td (" +
    value +
    ") Tj ET\n";
  let page = "0.08 0.1 0.12 rg 0 718 595 124 re f\n0.74 0.99 0.33 rg\n";
  page += line(42, 798, "B", 16, "GymNexaGen   /   OWNER SECURITY");
  page += "1 1 1 rg\n" + line(42, 753, "B", 25, "Your recovery codes");
  page +=
    "0.08 0.1 0.12 rg\n" +
    line(
      42,
      686,
      "B",
      11,
      "Generated " + stamp + " UTC    /    20 single-use codes",
    );
  page += line(
    42,
    662,
    "R",
    11,
    "Keep this PDF private. Store it offline and mark each code after use.",
  );
  codes.forEach((code, i) => {
    const y = 618 - i * 25;
    if (i % 2 === 0)
      page += "0.94 0.96 0.93 rg 42 " + (y - 7) + " 511 24 re f\n";
    page +=
      "0.08 0.1 0.12 rg\n" +
      line(54, y, "B", 10, String(i + 1).padStart(2, "0")) +
      line(96, y, "M", 14, code);
  });
  page += line(42, 96, "B", 12, "Forgot password?  >  Owner recovery");
  page += line(
    42,
    75,
    "R",
    10,
    "Enter your registered email, an unused code and your new password.",
  );
  page += line(
    42,
    57,
    "R",
    10,
    "Generating new codes in Settings invalidates every code on this sheet.",
  );
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /B 4 0 R /R 5 0 R /M 6 0 R >> >> /Contents 7 0 R >>",
    ...["Helvetica-Bold", "Helvetica", "Courier"].map(
      (name) => "<< /Type /Font /Subtype /Type1 /BaseFont /" + name + " >>",
    ),
    "<< /Length " + page.length + " >>\nstream\n" + page + "endstream",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 8\n0000000000 65535 f\r\n";
  objects.forEach((obj, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n\r\n";
    pdf += i + 1 + " 0 obj\n" + obj + "\nendobj\n";
  });
  pdf +=
    xref +
    "trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n" +
    pdf.length +
    "\n%%EOF\n";
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "GymNexaGen-Recovery-" + stamp.replace(/[: ]/g, "-") + ".pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
