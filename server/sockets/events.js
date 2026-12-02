export const SOCKET_EVENTS = {
  // Presence & Telemetry
  OS_PRESENCE: 'os:presence',
  OS_HEARTBEAT: 'os:heartbeat',
  SYSTEM_TELEMETRY: 'system:telemetry',
  SYSTEM_EVENT: 'system:event',

  // Virtual File System
  VFS_CREATED: 'vfs:created',
  VFS_UPDATED: 'vfs:updated',
  VFS_DELETED: 'vfs:deleted',
  VFS_RESTORED: 'vfs:restored',
  VFS_TREE_SYNC: 'vfs:tree_sync',

  // Messages & Guestbook
  MESSAGE_NEW: 'message:new',
  MESSAGE_READ: 'message:read',
  MESSAGE_DELETED: 'message:deleted',

  // Settings
  SETTINGS_UPDATED: 'settings:updated',

  // High Scores
  SCORE_NEW: 'score:new',
}

export default SOCKET_EVENTS
