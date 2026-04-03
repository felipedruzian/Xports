import app from "./app";
import { config } from "./config";

app.listen(config.appPort, config.appHost, () => {
  console.log(
    `Server listening on http://${config.appHost}:${config.appPort}`,
  );
});
