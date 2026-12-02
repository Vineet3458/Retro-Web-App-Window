import mongoose from 'mongoose'

const { Schema } = mongoose

const osSettingsSchema = new Schema(
  {
    profileKey: {
      type: String,
      default: 'default',
      unique: true,
      trim: true,
    },
    wallpaperId: {
      type: String,
      default: 'city',
      trim: true,
    },
    theme: {
      type: String,
      enum: ['win98-classic', 'win98-dark', 'high-contrast'],
      default: 'win98-classic',
    },
    crtScanlines: {
      type: Boolean,
      default: false,
    },
    animations: {
      type: Boolean,
      default: true,
    },
    soundEnabled: {
      type: Boolean,
      default: true,
    },
    soundScheme: {
      startup: { type: String, default: 'chime.wav', trim: true },
      shutdown: { type: String, default: 'chime.wav', trim: true },
      click: { type: String, default: 'click.wav', trim: true },
      error: { type: String, default: 'beep.wav', trim: true },
      notify: { type: String, default: 'tada.wav', trim: true },
      minimize: { type: String, default: 'click.wav', trim: true },
    },
    skipBoot: {
      type: Boolean,
      default: false,
    },
    desktopIconSize: {
      type: String,
      enum: ['small', 'medium', 'large'],
      default: 'medium',
    },
  },
  {
    timestamps: true,
  }
)

const OsSettings = mongoose.model('OsSettings', osSettingsSchema)
export default OsSettings
