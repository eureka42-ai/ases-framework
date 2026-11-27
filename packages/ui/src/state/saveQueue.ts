// Pure save controller (no React): coalesces edits, chains revisions and handles conflicts.
// Kept free of TS-only syntax so `node --test` can run it with native type stripping.

export interface SaveDeps<P, A, S extends { revision: string }> {
  saveProject(project: P, revision: string): Promise<string>;
  saveAnswers(answers: A, revision: string): Promise<string>;
  load(): Promise<S>;
  /** keepLocal is true when newer edits arrived while this save was in flight. */
  onLoaded(state: S, keepLocal: boolean): void;
  onConflict(): Promise<void>;
  onError(message: string): void;
}

export class SaveQueue<P, A, S extends { revision: string }> {
  revision: string;
  #deps: SaveDeps<P, A, S>;
  #pending: { project?: P; answers?: A } = {};
  #chain: Promise<void> = Promise.resolve();

  constructor(deps: SaveDeps<P, A, S>, revision: string) {
    this.#deps = deps;
    this.revision = revision;
  }

  get hasPending(): boolean { return this.#pending.project !== undefined || this.#pending.answers !== undefined; }
  setProject(project: P): void { this.#pending.project = project; }
  setAnswers(answers: A): void { this.#pending.answers = answers; }

  flush(): Promise<void> {
    this.#chain = this.#chain.then(() => this.#run());
    return this.#chain;
  }

  async #run(): Promise<void> {
    const { project, answers } = this.#pending;
    if (project === undefined && answers === undefined) return;
    this.#pending = {};
    try {
      if (project !== undefined) this.revision = await this.#deps.saveProject(project, this.revision);
      if (answers !== undefined) this.revision = await this.#deps.saveAnswers(answers, this.revision);
      const state = await this.#deps.load();
      this.revision = state.revision;
      this.#deps.onLoaded(state, this.hasPending);
    } catch (error) {
      if ((error as { status?: unknown }).status === 409) {
        this.#pending = {}; // a full copy of the old state must not overwrite what changed outside
        await this.#deps.onConflict();
        return;
      }
      // Keep unsaved edits; newer edits made meanwhile win.
      this.#pending = { ...(project !== undefined ? { project } : {}), ...(answers !== undefined ? { answers } : {}), ...this.#pending };
      this.#deps.onError(error instanceof Error ? error.message : String(error));
    }
  }
}
