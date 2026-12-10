# VERSIONVAULT

VERSIONVAULT is an independent version control system built from scratch. It provides a local repository for recording project history without relying on an external VCS implementation.

## Design goals

- Independent content storage owned by the repository itself.
- Commit history that records how a project evolves over time.
- Straightforward repository management through a small command-line interface.

## Current functionality

Repository initialization is the only implemented operation. `versionvault init` creates a `.versionvault` directory in the current working directory and writes `metadata.json` with the repository format version and the initialization timestamp. Running it again in an initialized directory reports that the repository already exists and leaves the metadata untouched.

File tracking, staging, commits and branches are not implemented yet.

## Technology

- TypeScript with strict compiler settings
- Node.js built-in APIs
- Vitest for unit tests
- npm for scripts and dependency management

## Installation and setup

Requires Node.js 22.12 or newer and npm.

```sh
npm install
npm run build
```

The build produces the `versionvault` executable in `dist/`. To make it available from any directory, link the package globally:

```sh
npm link
```

## Build and test

| Command | Purpose |
| --- | --- |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm run typecheck` | Check types without emitting files |
| `npm test` | Run the unit tests once |
| `npm run test:watch` | Run the unit tests in watch mode |
| `npm run dev` | Watch and recompile on source changes |

## Usage

```sh
cd /path/to/project
versionvault init
```

First run:

```
Initialized VERSIONVAULT repository at /path/to/project/.versionvault (format version 1).
```

Subsequent runs:

```
VERSIONVAULT repository already exists at /path/to/project/.versionvault.
```

## Future scope (planned, not implemented)

The following capabilities describe the long-term direction of VERSIONVAULT. They are plans only and are not available in the current release:

- Content-addressed storage and file tracking.
- Staging and commit history management.
- Branch creation, switching and management.
- Diff generation and change inspection.
- Three-way merging and conflict resolution.
- Repository integrity checks and crash recovery.
- Efficient storage and performance for large repositories.
- Automated testing against Git for supported operations.

## License

MIT. See [LICENSE](LICENSE).
