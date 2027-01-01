/** What the browser's page for extensions can do with them. */
export interface ExtensionsApi {
  getExtensionsInfo: () => Promise<{ id: string }[]>;
  updateProfileConfiguration: (changes: { inDeveloperMode: boolean }) => Promise<void>;
  reload: (id: string) => Promise<void>;
}
