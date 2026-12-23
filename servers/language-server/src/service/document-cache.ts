/** Tracks cached analysis only for documents that are currently open. */
export class DocumentCache<T> {
  protected readonly documents: Map<string, T | undefined> = new Map<string, T | undefined>();

  open(path: string): void {
    this.documents.set(path, undefined);
  }

  close(path: string): void {
    this.documents.delete(path);
  }

  protected rememberOpenDocument(path: string | undefined, value: T): void {
    if (path !== undefined && this.documents.has(path)) this.documents.set(path, value);
  }
}
