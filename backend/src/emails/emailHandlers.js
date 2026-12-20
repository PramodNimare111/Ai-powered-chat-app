import { sendMail } from "../lib/mailer.js";
import { createWelcomeEmailTemplate } from "../emails/emailTemplates.js";

export const sendWelcomeEmail = async (email, name, clientURL) => {
  const result = await sendMail({
    to: email,
    subject: "Welcome to CueChat!",
    html: createWelcomeEmailTemplate(name, clientURL),
    text: `Welcome to CueChat, ${name}! Open the app: ${clientURL}`,
  });

  if (result.provider !== "console") {
    console.log(
      `Welcome email sent via ${result.provider}${result.id ? ` (id: ${result.id})` : ""}`
    );
  }
};