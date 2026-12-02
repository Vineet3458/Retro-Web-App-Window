import mongoose from 'mongoose'

const { Schema } = mongoose

const MAX_CONTENT_BYTES = 2 * 1024 * 1024 // 2 MB

const vfsNodeSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: ['root', 'drive', 'folder', 'file'],
      required: true,
    },
    parentId: {
      type: Schema.Types.ObjectId,
      ref: 'VfsNode',
      default: null,
      index: true,
    },
    path: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    mimeType: {
      type: String,
      default: 'application/octet-stream',
      trim: true,
    },
    extension: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
    content: {
      type: String,
      default: '',
      validate: {
        validator(val) {
          return Buffer.byteLength(val || '', 'utf8') <= MAX_CONTENT_BYTES
        },
        message: 'File content exceeds the 2MB limit',
      },
    },
    sizeBytes: {
      type: Number,
      default: 0,
      min: 0,
    },
    icon: {
      type: String,
      default: 'file_text',
      trim: true,
    },
    isSystem: {
      type: Boolean,
      default: false,
    },
    isTrashed: {
      type: Boolean,
      default: false,
      index: true,
    },
    originalParentId: {
      type: Schema.Types.ObjectId,
      ref: 'VfsNode',
      default: null,
    },
    originalPath: {
      type: String,
      default: null,
      trim: true,
    },
    createdBy: {
      type: String,
      default: 'system',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

vfsNodeSchema.index({ parentId: 1, name: 1, isTrashed: 1 })
vfsNodeSchema.index({ isTrashed: 1, path: 1 })

vfsNodeSchema.pre('save', function computeSizeBytes(next) {
  if (this.type === 'file') {
    const contentBytes = Buffer.byteLength(this.content || '', 'utf8')
    if (this.isModified('content') || contentBytes > 0 || !this.sizeBytes) {
      this.sizeBytes = contentBytes
    }
  } else {
    this.sizeBytes = 0
  }
  next()
})

const VfsNode = mongoose.model('VfsNode', vfsNodeSchema)
export default VfsNode
