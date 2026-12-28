import { parentPort, workerData } from 'node:worker_threads';
import { parseSessionFile } from './files.mjs';

parentPort.postMessage(workerData.map(({file, mtimeMs, size}) => ({
  info: parseSessionFile(file), mtimeMs, size,
})));
