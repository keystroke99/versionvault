import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  initializeRepository,
  METADATA_FILE_NAME,
  REPOSITORY_DIRECTORY_NAME,
  REPOSITORY_FORMAT_VERSION,
  RepositoryError,
} from '../src/core/repository.js';
import type { RepositoryMetadata } from '../src/types/index.js';

let workspaceRoot: string;
let cwd: string;

beforeEach(async () => {
  workspaceRoot = await mkdtemp(join(tmpdir(), 'versionvault-test-'));
  cwd = join(workspaceRoot, 'project');
  await mkdir(cwd);
});

afterEach(async () => {
  await rm(workspaceRoot, { recursive: true, force: true });
});

async function readMetadata(directory: string): Promise<RepositoryMetadata> {
  const contents = await readFile(join(directory, REPOSITORY_DIRECTORY_NAME, METADATA_FILE_NAME), 'utf8');
  return JSON.parse(contents) as RepositoryMetadata;
}

describe('initializeRepository', () => {
  it('creates the repository directory and reports creation', async () => {
    const before = Date.now();
    const result = await initializeRepository(cwd);

    expect(result.status).toBe('created');
    expect(result.repositoryPath).toBe(join(cwd, REPOSITORY_DIRECTORY_NAME));
    expect(result.metadataPath).toBe(join(cwd, REPOSITORY_DIRECTORY_NAME, METADATA_FILE_NAME));
    expect((await stat(result.repositoryPath)).isDirectory()).toBe(true);
    expect(Date.parse(result.metadata.initializedAt)).toBeGreaterThanOrEqual(before);
  });

  it('writes metadata containing the format version and initialization timestamp', async () => {
    const before = Date.now();
    await initializeRepository(cwd);

    const metadata = await readMetadata(cwd);
    expect(metadata.formatVersion).toBe(REPOSITORY_FORMAT_VERSION);
    expect(metadata.initializedAt).toBe(new Date(metadata.initializedAt).toISOString());
    expect(Date.parse(metadata.initializedAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(metadata.initializedAt)).toBeLessThanOrEqual(Date.now());
  });

  it('detects an existing repository and leaves its metadata unchanged', async () => {
    const first = await initializeRepository(cwd);
    const sentinel = '{"formatVersion":1,"initializedAt":"2020-01-01T00:00:00.000Z"}\n';
    await writeFile(first.metadataPath, sentinel, 'utf8');

    const second = await initializeRepository(cwd);

    expect(second.status).toBe('existing');
    expect(second.repositoryPath).toBe(first.repositoryPath);
    expect(second.metadata).toEqual(await readMetadata(cwd));
    expect(await readFile(first.metadataPath, 'utf8')).toBe(sentinel);
  });

  it('rejects invalid filesystem paths and corrupt metadata', async () => {
    await expect(initializeRepository(join(workspaceRoot, 'missing'))).rejects.toThrow(RepositoryError);

    const filePath = join(workspaceRoot, 'not-a-directory');
    await writeFile(filePath, '', 'utf8');
    await expect(initializeRepository(filePath)).rejects.toThrow(/not a directory/);

    const blockedRepositoryPath = join(cwd, REPOSITORY_DIRECTORY_NAME);
    await writeFile(blockedRepositoryPath, '', 'utf8');
    await expect(initializeRepository(cwd)).rejects.toThrow(/not a directory/);

    await rm(blockedRepositoryPath);
    await mkdir(blockedRepositoryPath);
    await writeFile(join(blockedRepositoryPath, METADATA_FILE_NAME), 'not json', 'utf8');
    await expect(initializeRepository(cwd)).rejects.toThrow(/not valid JSON/);
  });

  it('is idempotent across repeated initialization', async () => {
    const first = await initializeRepository(cwd);
    const second = await initializeRepository(cwd);
    const third = await initializeRepository(cwd);

    expect(first.status).toBe('created');
    expect(second.status).toBe('existing');
    expect(third.status).toBe('existing');
    expect(second.metadata).toEqual(first.metadata);
    expect(third.metadata).toEqual(first.metadata);
  });
});
