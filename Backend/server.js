import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import connectToDb from "./src/config/db.js";
import app from "./src/app.js";

export const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.on("uncaughtException", (err) => {
  console.log("UNCAUGHT EXCEPTION! 💥 Shutting down...");
  console.log(err.name, err.message);
  process.exit(1);
});

const port = process.env.PORT || 5000;

let server;

try {
  await connectToDb();
  server = app.listen(port, () => {
    console.log("Server is running on port", port);
  });
} catch (error) {
  console.error("Server not connected:", error.message);
  process.exit(1);
}

process.on("unhandledRejection", (err) => {
  console.log("UNHANDLED REJECTION! 💥 Shutting down...");
  console.log(err.name, err.message);
  if (server) {
    server.close(() => {
      process.exit(1);
    });
  } else {
    process.exit(1);
  }
});
