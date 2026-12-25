// Starts the built admin. Hosting companies say in PORT where it has to listen; on your own computer it is
// 3001, because the store has 3000.
import { createRequire } from "node:module";

process.env.PORT ||= "3001";
process.argv = [process.argv[0], "next", "start"];
createRequire(import.meta.url)("next/dist/bin/next");
