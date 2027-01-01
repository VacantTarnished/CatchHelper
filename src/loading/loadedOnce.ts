/** Something that is loaded when it is needed for the first time, and then kept. After a failure the next one who needs it tries again. */
export class LoadedOnce<Loaded> {
  private loading?: Promise<Loaded>;

  constructor(private readonly load: () => Promise<Loaded>) {}

  async get(): Promise<Loaded> {
    this.loading ??= this.load();
    const current: Promise<Loaded> = this.loading;

    try {
      return await current;
    } catch (error) {
      // Somebody else who waited for the same can have started the next try already.
      if (this.loading === current) {
        this.loading = undefined;
      }

      throw error;
    }
  }
}
