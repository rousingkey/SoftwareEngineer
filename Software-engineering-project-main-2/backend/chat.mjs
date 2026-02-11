import OpenAI from "openai";
import dotenv from "dotenv";
import readline from "node:readline";
import { saveMarkdownToPDF } from "./savePDF.mjs";

dotenv.config({ path: ".env", override: true });
if (!process.env.OPENAI_API_KEY) {
  console.error("Missing OPENAI_API_KEY in .env");
  process.exit(1);
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "> " });
const messages = [{ role: "system", content: "You are a concise, helpful assistant. Use clean Markdown in answers." }];

let lastAnswer = ""; 
console.log("Hello! Ask me a question. Commands: /pdf [name].pdf to save what I said as a PDF   '/reset' to reset the chat   /exit");
rl.prompt();

rl.on("line", async (line) => {
  const input = line.trim();
  if (!input) { rl.prompt(); return; }

  
  if (input === "/exit") { console.log("bye!"); process.exit(0); }
  if (input === "/reset") {
    messages.splice(1); 
    lastAnswer = "";
    console.log("(context cleared)\n");
    rl.prompt();
    return;
  }
  if (input.startsWith("/pdf")) {
    const parts = input.split(" ");
    const out = parts[1]?.endsWith(".pdf") ? parts[1] : (parts[1] ? parts[1] + ".pdf" : "output.pdf");
    if (!lastAnswer) { console.log("No answer to save yet.\n"); rl.prompt(); return; }
    try {
      const path = await saveMarkdownToPDF(lastAnswer, out);
      console.log(`Saved PDF → ${path}\n`);
    } catch (e) {
      console.error("PDF error:", e?.message || e);
    }
    rl.prompt();
    return;
  }

 
  messages.push({ role: "user", content: input });

  try {
    const resp = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      temperature: 0.2
    });

    lastAnswer = resp.choices[0]?.message?.content?.trim() ?? "";
    console.log("\n" + lastAnswer + "\n");
    messages.push({ role: "assistant", content: lastAnswer });
  } catch (err) {
    console.error("\nError:", err?.message || err);
  }

  rl.prompt();
});

rl.on("SIGINT", () => { console.log("\nbye!"); process.exit(0); });
