import { Inngest } from "inngest";

export const inngest = new Inngest({
  id: "ai-decision-flow",
  isDev: process.env.NODE_ENV !== "production",
});
