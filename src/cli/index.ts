#!/usr/bin/env node
import { initCommand } from './commands/init.js';

const USAGE = `VERSIONVAULT

Usage:
  versionvault init    Initialize a repository in the current directory

Commands:
  init                 Initialize a VERSIONVAULT repository
`;

async function main(argv: readonly string[]): Promise<number> {
  const [command, ...rest] = argv;

  if (command === undefined) {
    process.stdout.write(USAGE);
    return 1;
  }
  if (command !== 'init') {
    process.stderr.write(`Error: unknown command '${command}'.\n\n${USAGE}`);
    return 1;
  }
  if (rest.length > 0) {
    process.stderr.write(`Error: 'init' does not accept arguments.\n\n${USAGE}`);
    return 1;
  }

  const result = await initCommand();
  const output = result.exitCode === 0 ? process.stdout : process.stderr;
  output.write(`${result.message}\n`);
  return result.exitCode;
}

main(process.argv.slice(2))
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Error: ${message}\n`);
    process.exitCode = 1;
  });
