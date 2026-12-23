import mail from "../dist/server/mail.js";
try {
  await mail.verifySmtp();
  console.log(
    "Adresses valides et authentification SMTP réussie. Aucun message envoyé.",
  );
} catch (err) {
  const messages = {
    MAIL_ADDRESS_INVALID: "Vérifiez SMTP_FROM et CONTACT_TO.",
    SMTP_CONFIG_INVALID:
      "Vérifiez SMTP_HOST, SMTP_PORT, SMTP_USER et SMTP_PASS.",
    EAUTH: "Le serveur a refusé l’authentification SMTP.",
    EDNS: "Impossible de résoudre le nom du serveur SMTP.",
    ETIMEDOUT: "La connexion au serveur SMTP a expiré.",
    ESOCKET: "Échec de la connexion réseau ou TLS au serveur SMTP.",
  };
  console.error(
    messages[err.code] ||
      messages[err.message] ||
      "Échec de la vérification SMTP.",
  );
  process.exitCode = 1;
}
