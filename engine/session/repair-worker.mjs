import { parentPort, workerData } from "node:worker_threads";
import { scanForRepairs } from "./repair.mjs";

parentPort.postMessage(scanForRepairs(workerData.dir, workerData.maxFiles));
