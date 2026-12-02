import mongoose from 'mongoose'

const { Schema } = mongoose

const highScoreSchema = new Schema(
  {
    game: {
      type: String,
      default: 'minesweeper',
      trim: true,
    },
    playerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'expert'],
      default: 'beginner',
      index: true,
    },
    timeSeconds: {
      type: Number,
      required: true,
      min: 1,
      max: 9999,
    },
    rows: {
      type: Number,
      default: 9,
      min: 5,
      max: 30,
    },
    cols: {
      type: Number,
      default: 9,
      min: 5,
      max: 40,
    },
    mines: {
      type: Number,
      default: 10,
      min: 1,
      max: 500,
    },
  },
  {
    timestamps: true,
  }
)

highScoreSchema.index({ difficulty: 1, timeSeconds: 1, createdAt: 1 })

const HighScore = mongoose.model('HighScore', highScoreSchema)
export default HighScore
