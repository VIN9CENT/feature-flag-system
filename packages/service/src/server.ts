import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

app.listen(env.port, env.host, () => {
  console.log(
    `Feature flag service listening at http://${env.host}:${env.port}`,
  );
});
