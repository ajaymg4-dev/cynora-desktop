// Types for the `window.cynora` bridge builder.

export type CynoraBridge = Record<string, any>;

export declare function createCynoraBridge(ipcRenderer: unknown): CynoraBridge;
