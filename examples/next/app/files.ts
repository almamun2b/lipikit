export interface StoredFile {
  type: string;
  bytes: ArrayBuffer;
}

const shared = globalThis as { exampleFiles?: Map<string, StoredFile> };

/** Stands in for your storage, such as S3. The files are gone after a restart. */
export const files = (shared.exampleFiles ??= new Map<string, StoredFile>());
