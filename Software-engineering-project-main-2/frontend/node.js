import OpenAI from "openai";
import readline from "node:readline";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: "> "
});

const messages = [{ role: "system", content: "You are a helpful assistant." }];

console.log("Chat started (Ctrl+C to quit)");
rl.prompt();

rl.on("line", async (line) => {
  messages.push({ role: "user", content: line });
  const resp = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages
  });
  const answer = resp.choices[0].message.content;
  console.log("\n" + answer + "\n");
  messages.push({ role: "assistant", content: answer });
  rl.prompt();
});
