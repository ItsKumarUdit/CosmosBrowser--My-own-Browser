const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electronAPI", {
  summarizePage: (text) => ipcRenderer.invoke("summarize-page", text),
  saveRecording: (buffer) => ipcRenderer.invoke("save-recording", buffer)
});
