import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Submissions
  listSubmissions: () => ipcRenderer.invoke('submissions:list'),
  getSubmission: (id: string) => ipcRenderer.invoke('submissions:get', id),
  saveSubmission: (sub: any) => ipcRenderer.invoke('submissions:save', sub),
  deleteSubmission: (id: string) => ipcRenderer.invoke('submissions:delete', id),
  duplicateSubmission: (id: string) => ipcRenderer.invoke('submissions:duplicate', id),

  // Templates
  listTemplates: () => ipcRenderer.invoke('templates:list'),
  importTemplate: () => ipcRenderer.invoke('templates:import'),
  deleteTemplate: (id: string) => ipcRenderer.invoke('templates:delete', id),
  extractFields: (templateId: string) => ipcRenderer.invoke('templates:extract-fields', templateId),
  toggleTemplate: (id: string, enabled: boolean) => ipcRenderer.invoke('templates:toggle', id, enabled),
  getTemplateFileBytes: (templateId: string) => ipcRenderer.invoke('templates:get-file-bytes', templateId),
  getDocxPreview: (templateId: string) => ipcRenderer.invoke('templates:docx-preview', templateId),
  applyDocxBlanks: (templateId: string, replacements: any[]) => ipcRenderer.invoke('templates:apply-docx-blanks', templateId, replacements),
  revertDocxPlaceholders: (templateId: string) => ipcRenderer.invoke('templates:revert-docx-placeholders', templateId),

  // Mappings
  getMappings: (templateId: string) => ipcRenderer.invoke('mappings:get', templateId),
  saveMappings: (templateId: string, mappings: any[]) => ipcRenderer.invoke('mappings:save', templateId, mappings),
  exportMappings: (templateId: string) => ipcRenderer.invoke('mappings:export', templateId),
  importMappings: (templateId: string) => ipcRenderer.invoke('mappings:import', templateId),

  // Generation
  generateAll: (submissionId: string) => ipcRenderer.invoke('generate:all', submissionId),
  generateSingle: (submissionId: string, templateId: string) => ipcRenderer.invoke('generate:single', submissionId, templateId),
  downloadZip: (submissionId: string) => ipcRenderer.invoke('generate:zip', submissionId),
  openOutputFolder: (submissionId: string) => ipcRenderer.invoke('generate:open-folder', submissionId),

  // Generation progress (push events)
  onGenerationProgress: (callback: (progress: any) => void) => {
    const handler = (_event: any, progress: any) => callback(progress);
    ipcRenderer.on('generate:progress', handler);
    return () => { ipcRenderer.removeListener('generate:progress', handler); };
  },

  // CAEN
  searchCaen: (query: string) => ipcRenderer.invoke('caen:search', query),

  // Settings
  getSetting: (key: string) => ipcRenderer.invoke('settings:get', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),

  // Custom Fields
  listCustomFields: () => ipcRenderer.invoke('custom-fields:list'),
  saveCustomFields: (defs: any[]) => ipcRenderer.invoke('custom-fields:save', defs),
});
