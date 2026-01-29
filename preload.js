const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('api', {
  // Execute SELECT query - returns array of rows
  query: (sql, params) => ipcRenderer.invoke('db:query', sql, params),
  
  // Execute INSERT/UPDATE/DELETE - returns changes info
  run: (sql, params) => ipcRenderer.invoke('db:run', sql, params),
  
  // Get single row - returns object or null
  get: (sql, params) => ipcRenderer.invoke('db:get', sql, params),
  
  // Clear all data (for backup restore)
  clearAllData: () => ipcRenderer.invoke('db:clearAllData'),
  
  // Bulk insert
  insertMany: (table, columns, values) => ipcRenderer.invoke('db:insertMany', table, columns, values)
});

// Expose other safe APIs
contextBridge.exposeInMainWorld('app', {
  platform: process.platform,
  version: process.versions.electron
});

console.log('✅ Preload script loaded');
