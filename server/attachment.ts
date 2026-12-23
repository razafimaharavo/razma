import { fileFormat } from "../content/attachment";

export type Attachment = {
  filename: string;
  content: Buffer;
  contentType: string;
  contentDisposition: "attachment";
};

const signatures = {
  "application/pdf": Buffer.from("%PDF-"),
  "image/png": Buffer.from("89504e470d0a1a0a", "hex"),
  "image/jpeg": Buffer.from("ffd8ff", "hex"),
};
export async function checkedAttachment(
  file: File,
): Promise<Attachment | undefined> {
  const contentType = fileFormat(file);
  if (!contentType) return;
  const content = Buffer.from(await file.arrayBuffer());
  const signature = signatures[contentType];
  if (!content.subarray(0, signature.length).equals(signature)) return;
  const dot = file.name.lastIndexOf(".");
  const name = file.name
    .slice(0, dot)
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "_")
    .trim()
    .slice(0, 95);
  return {
    filename: (name || "document") + file.name.slice(dot).toLowerCase(),
    content,
    contentType,
    contentDisposition: "attachment",
  };
}
