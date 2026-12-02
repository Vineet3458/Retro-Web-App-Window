import mongoose from 'mongoose'

const { Schema } = mongoose

const systemEventSchema = new Schema({
  type: {
    type: String,
    enum: [
      'BOOT',
      'VFS_CREATE',
      'VFS_UPDATE',
      'VFS_DELETE',
      'VFS_RESTORE',
      'SETTINGS_UPDATE',
      'MESSAGE_NEW',
      'SCORE_NEW',
      'VISITOR_JOIN',
      'VISITOR_LEAVE',
      'SYSTEM',
    ],
    required: true,
    index: true,
  },
  source: {
    type: String,
    default: 'system',
    trim: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 60 * 60 * 24 * 7, // 7-day TTL
  },
})

systemEventSchema.index({ createdAt: -1 })

const SystemEvent = mongoose.model('SystemEvent', systemEventSchema)
export default SystemEvent
