import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import type { Stats } from 'node:fs';
import { join, resolve } from 'node:path';
import type { InitializationResult, RepositoryMetadata } from '../types/index.js';

/** Format version written by this release of VERSIONVAULT. */
export const REPOSITORY_FORMAT_VERSION = 1;

export const REPOSITORY_DIRECTORY_NAME = '.versionvault';
export const METADATA_FILE_NAME = 'metadata.json';

/** Raised when a repository cannot be initialized or read. */
export class RepositoryError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RepositoryError';
  }
}

/**
 * Initializes a VERSIONVAULT repository in `cwd`.
 *
 * Returns an `existing` result without modifying metadata when a repository
 * is already present. Filesystem and metadata problems are reported as
 * `RepositoryError` so callers can present a clear message.
 */
export async function initializeRepository(cwd: string = process.cwd()): Promise<InitializationResult> {
  const root = resolve(cwd);
  await assertDirectoryExists(root);

  const repositoryPath = join(root, REPOSITORY_DIRECTORY_NAME);
  const metadataPath = join(repositoryPath, METADATA_FILE_NAME);

  const existing = await statIfExists(repositoryPath);
  if (existing) {
    if (!existing.isDirectory()) {
      throw new RepositoryError(`Cannot initialize repository: '${repositoryPath}' exists and is not a directory.`);
    }
    const metadata = await readMetadata(metadataPath);
    return { status: 'existing', repositoryPath, metadataPath, metadata };
  }

  const metadata: RepositoryMetadata = {
    formatVersion: REPOSITORY_FORMAT_VERSION,
    initializedAt: new Date().toISOString(),
  };

  try {
    await mkdir(repositoryPath);
    await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });
  } catch (error) {
    throw new RepositoryError(`Failed to create repository at '${repositoryPath}': ${describeError(error)}`, {
      cause: error,
    });
  }

  return { status: 'created', repositoryPath, metadataPath, metadata };
}

async function assertDirectoryExists(path: string): Promise<void> {
  let stats: Stats;
  try {
    stats = await stat(path);
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) {
      throw new RepositoryError(`Cannot initialize repository: path '${path}' does not exist.`);
    }
    throw new RepositoryError(`Cannot access path '${path}': ${describeError(error)}`, { cause: error });
  }
  if (!stats.isDirectory()) {
    throw new RepositoryError(`Cannot initialize repository: path '${path}' is not a directory.`);
  }
}

async function statIfExists(path: string): Promise<Stats | undefined> {
  try {
    return await stat(path);
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) {
      return undefined;
    }
    throw new RepositoryError(`Cannot access '${path}': ${describeError(error)}`, { cause: error });
  }
}

async function readMetadata(metadataPath: string): Promise<RepositoryMetadata> {
  let contents: string;
  try {
    contents = await readFile(metadataPath, 'utf8');
  } catch (error) {
    if (hasErrorCode(error, 'ENOENT')) {
      throw new RepositoryError(`Cannot initialize repository: '${metadataPath}' is missing from an existing repository.`);
    }
    throw new RepositoryError(`Cannot read repository metadata at '${metadataPath}': ${describeError(error)}`, {
      cause: error,
    });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(contents) as unknown;
  } catch (error) {
    throw new RepositoryError(`Repository metadata at '${metadataPath}' is not valid JSON.`, { cause: error });
  }

  if (!isRepositoryMetadata(parsed)) {
    throw new RepositoryError(`Repository metadata at '${metadataPath}' has an invalid format.`);
  }
  return parsed;
}

function isRepositoryMetadata(value: unknown): value is RepositoryMetadata {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['formatVersion'] === 'number' &&
    Number.isInteger(candidate['formatVersion']) &&
    typeof candidate['initializedAt'] === 'string'
  );
}

function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
