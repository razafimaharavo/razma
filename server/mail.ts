import nodemailer, { SendMailOptions } from "nodemailer";
import { dictionaries, fields, Lang } from "../content";
import { join } from "node:path";
import type { Attachment } from "./attachment";
type Lead = Record<(typeof fields)[number], string> & {
  attachment?: Attachment;
};
const email =
  /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;
export function validate(body: Record<string, unknown>, lang: Lang) {
  const lead = {} as Lead;
  if (
    body.website !== "" ||
    body.consent !== "on" ||
    Object.keys(body).length !== 11
  )
    return;
  for (const field of fields) {
    const v = body[field];
    if (
      typeof v !== "string" ||
      v.length > (field === "message" ? 3000 : field === "email" ? 254 : 120) ||
      /[\p{Cc}\u2028\u2029]/u.test(
        field === "message" ? v.replace(/[\r\n]/g, "") : v,
      )
    )
      return;
    lead[field] = v.trim();
  }
  const d = dictionaries[lang];
  if (
    !email.test(lead.email) ||
    lead.email.split("@")[0].length > 64 ||
    lead.name.length < 2 ||
    lead.message.length < 10 ||
    ![...d.titles, d.form[5]].includes(lead.project) ||
    (lead.message.match(/https?:/gi)?.length ?? 0) > 2
  )
    return;
  return lead;
}
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
function emailMarkup(lead: Lead, lang: Lang, date: string, ack: boolean) {
  const d = dictionaries[lang];
  const rtl = lang === "ar-AE";
  const heading = d.mail[Number(ack)];
  const field = (
    i: number,
    wide: boolean,
  ) => `<td ${wide ? 'colspan="2"' : 'width="50%"'} class="field" valign="top" style="padding:12px 10px;overflow-wrap:anywhere;word-break:break-word">
<div style="font-size:13px;font-weight:bold;color:#496175;margin-bottom:4px">${escape(d.labels[i])}</div>
<div dir="auto" style="font-size:16px;color:#102339">${escape(lead[fields[i]] || "—").replace(/\r?\n/g, "<br>")}</div></td>`;
  const section = (num: number, pairs: number[][]) => `
<tr><td class="pad" style="padding:24px 32px 0">
<h2 style="font-size:18px;line-height:1.4;margin:0 0 12px;color:#102339"><span style="color:#007666">0${num}</span> &nbsp; ${escape(d.enquiry[num - 1])}</h2>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed;background:#f4f8fa;border:1px solid #dae5ea;border-radius:12px">
${pairs.map((pair) => `<tr>${pair.map((i) => field(i, pair.length === 1)).join("")}</tr>`).join("")}
</table></td></tr>`;
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${rtl ? "rtl" : "ltr"}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(heading)}</title>
<style>@media only screen and (max-width:520px){.pad{padding-inline:18px!important}.field{display:block!important;width:auto!important;padding:9px 12px!important}.outer{padding:10px!important}h1{font-size:23px!important}}</style>
</head>
<body style="margin:0;background:#edf4f7;color:#102339;font:16px/1.55 Arial,sans-serif">
<table width="100%" role="presentation" cellpadding="0" cellspacing="0" bgcolor="#edf4f7"><tr><td class="outer" align="center" style="padding:28px 12px">
<!--[if mso]><table role="presentation" width="620" align="center"><tr><td><![endif]-->
<table dir="${rtl ? "rtl" : "ltr"}" role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#ffffff" style="max-width:620px;table-layout:fixed;border-radius:18px;overflow:hidden;text-align:${rtl ? "right" : "left"};font-family:Arial,sans-serif">
<tr><td class="pad" bgcolor="#102339" style="padding:28px 32px;border-bottom:4px solid #55e5bd">
<img alt="RAZMA" src="cid:brand@razma" width="144" style="display:block;color:white;border:0">
<h1 style="margin:24px 0 0;font-size:27px;line-height:1.3;color:#fff">${escape(heading)}</h1></td></tr>
${
  ack
    ? `<tr><td class="pad" style="padding:32px 32px 8px;font-size:17px;line-height:1.75;color:#102339">${escape(d.mail[2])}</td></tr>`
    : section(1, [
        [0, 1],
        [2, 3],
      ]) + section(2, [[4], [5, 6], [7]])
}
<tr><td class="pad" style="padding:24px 32px;font-size:13px;color:#496175">${escape(d.mail[3])} · <span dir="ltr">${escape(date)}</span></td></tr>
<tr><td class="pad" style="padding:18px 32px;border-top:1px solid #dae5ea;color:#007666;font-size:13px;font-weight:bold" lang="en" dir="ltr">RAZMA &nbsp; · &nbsp; Your vision. Our technology.</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
export function templates(lead: Lead, lang: Lang, now = new Date()) {
  const d = dictionaries[lang],
    date = now.toLocaleString(lang, { timeZone: "UTC" }) + " UTC";
  return [false, true].map((ack) => {
    const subject = "RAZMA · " + d.mail[Number(ack)];
    const rows = ack
      ? [
          [d.mail[1], d.mail[2]],
          [d.mail[3], date],
        ]
      : [
          ...fields.map((f, i) => [d.labels[i], lead[f] || "—"]),
          [d.mail[3], date],
        ];
    return {
      subject,
      text: subject + "\n\n" + rows.map((r) => r.join("\n")).join("\n\n"),
      html: emailMarkup(lead, lang, date, ack),
    };
  });
}
export function mailAddresses(env = process.env) {
  const raw = env.SMTP_FROM || "";
  const to = env.CONTACT_TO;
  // Only a single mailbox is allowed. Pass the display name separately to Nodemailer.
  const named = raw.match(/^([\p{L}\p{M}\p{N} ._'’&-]{1,100})<([^<>]+)>$/u);
  const address = named ? named[2] : raw;
  if (!email.test(address) || !to || !email.test(to))
    throw new Error("MAIL_ADDRESS_INVALID");
  return { from: { name: named?.[1].trim() || "RAZMA", address }, to };
}

function smtpTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  const port = Number(SMTP_PORT);
  if (!SMTP_HOST || ![465, 587].includes(port) || !SMTP_USER || !SMTP_PASS)
    throw new Error("SMTP_CONFIG_INVALID");
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 9000,
    disableUrlAccess: true,
    disableFileAccess: true,
  });
}
export async function verifySmtp() {
  mailAddresses();
  const transport = smtpTransport();
  try {
    await transport.verify();
  } finally {
    transport.close();
  }
}
export function smtp() {
  const transport = smtpTransport();
  return async (msg: SendMailOptions) => {
    const result = await transport.sendMail(msg);
    if (!result.accepted.length || result.rejected.length) throw Error();
  };
}
export async function deliver(
  lead: Lead,
  lang: Lang,
  send = smtp(),
  env = process.env,
) {
  const { from, to } = mailAddresses(env);
  const [request, receipt] = templates(lead, lang);
  const base = {
    from,
    attachments: [
      { filename: "logo.png", content: requireLogo(), cid: "brand@razma" },
    ],
  };
  await send({
    ...base,
    ...request,
    to,
    replyTo: lead.email,
    attachments: lead.attachment
      ? [...base.attachments, lead.attachment]
      : base.attachments,
  });
  try {
    await send({
      ...base,
      ...receipt,
      to: lead.email,
      headers: { "Auto-Submitted": "auto-replied" },
    });
    return { sent: true, ack: true };
  } catch {
    console.warn("ACK_FAILED");
    return { sent: true, ack: false };
  }
}
import { readFileSync } from "node:fs";
function requireLogo() {
  return readFileSync(
    join(
      process.cwd(),
      process.env.NODE_ENV === "development"
        ? "public/night.png"
        : "out/night.png",
    ),
  );
}
