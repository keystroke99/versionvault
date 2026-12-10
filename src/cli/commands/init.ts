import { initializeRepository } from '../../core/repository.js';

export interface CommandResult {
  message: string;
  exitCode: number;
}

/** Runs `versionvault init` for the given working directory. */
export async function initCommand(cwd: string = process.cwd()): Promise<CommandResult> {
  try {
    const result = await initializeRepository(cwd);
    if (result.status === 'existing') {
      return {
        message: `VERSIONVAULT repository already exists at ${result.repositoryPath}.`,
        exitCode: 0,
      };
    }
    return {
      message: `Initialized VERSIONVAULT repository at ${result.repositoryPath} (format version ${result.metadata.formatVersion}).`,
      exitCode: 0,
    };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { message: `Error: ${reason}`, exitCode: 1 };
  }
}
