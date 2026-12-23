const { server } = require("../dist/server/http");
const { deliver } = require("../dist/server/mail");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const transport = require("nodemailer").createTransport({
  jsonTransport: true,
});
server(mkdtempSync(tmpdir() + "/razma-"), (lead, lang) =>
  deliver(
    lead,
    lang,
    async (msg) => {
      if (lead.name === "Fail Test") throw Error();
      await transport.sendMail(msg);
    },
    { SMTP_FROM: "sender@example.org", CONTACT_TO: "inbox@example.org" },
  ),
).listen(3487, "127.0.0.1");
