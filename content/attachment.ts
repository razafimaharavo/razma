export const maxFileBytes = 5 * 1024 * 1024;
export const formats = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
} as const;
export const acceptFiles = Object.keys(formats)
  .map((ext) => "." + ext)
  .join(",");
export function fileFormat(file: File) {
  const ext = file.name.match(/\.(pdf|jpe?g|png)$/i)?.[1].toLowerCase() as
    keyof typeof formats | undefined;
  if (
    !ext ||
    file.size < 1 ||
    file.size > maxFileBytes ||
    file.name.length > 150 ||
    /[\p{Cc}\p{Cf}\\/]/u.test(file.name)
  )
    return;
  const type = formats[ext];
  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    file.type !== type
  )
    return;
  return type;
}
