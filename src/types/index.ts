/** Metadata written when a VERSIONVAULT repository is initialized. */
export interface RepositoryMetadata {
  formatVersion: number;
  initializedAt: string;
}

export type InitializationStatus = 'created' | 'existing';

/** Outcome of a repository initialization attempt. */
export interface InitializationResult {
  status: InitializationStatus;
  repositoryPath: string;
  metadataPath: string;
  metadata: RepositoryMetadata;
}
