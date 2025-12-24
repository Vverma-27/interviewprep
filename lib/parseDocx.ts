import mammoth from "mammoth";

/**
 * Parse DOCX text from a public or signed S3 URL
 */
export async function parseDOCXFromS3(
  buffer: Buffer<ArrayBuffer>
): Promise<string> {
  const { value } = await mammoth.extractRawText({
    buffer: buffer,
  });

  return value || "";
}
