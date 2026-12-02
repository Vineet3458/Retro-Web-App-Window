import mongoose from 'mongoose'

const { Schema } = mongoose

const messageSchema = new Schema(
  {
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    senderEmail: {
      type: String,
      default: '',
      trim: true,
      maxlength: 120,
    },
    subject: {
      type: String,
      default: '',
      trim: true,
      maxlength: 140,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    channel: {
      type: String,
      enum: ['contact', 'guestbook'],
      default: 'contact',
      index: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    visitorTag: {
      type: String,
      default: 'Visitor',
      trim: true,
      maxlength: 40,
    },
  },
  {
    timestamps: true,
  }
)

messageSchema.index({ channel: 1, createdAt: -1 })

const Message = mongoose.model('Message', messageSchema)
export default Message
