/** Extract plain text from a PDF buffer. Throws on corrupt/unreadable files. */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  if (!buffer.length) {
    throw new Error("The uploaded file is empty.");
  }

  // PDF magic header: %PDF
  const header = buffer.subarray(0, 4).toString("ascii");
  if (!header.startsWith("%PDF")) {
    throw new Error("Invalid file format. Please upload a PDF resume.");
  }

  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });

  try {
    const result = await parser.getText();
    const text = result.text?.trim();

    if (!text || text.length < 20) {
      throw new Error(
        "Could not extract readable text from this PDF. It may be scanned, encrypted, or corrupt."
      );
    }

    return text;
  } finally {
    await parser.destroy();
  }
}
