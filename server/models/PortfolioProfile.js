import mongoose from 'mongoose'

const { Schema } = mongoose

const statSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
)

const projectSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    desc: { type: String, required: true, trim: true },
    tech: { type: [String], default: [] },
    status: { type: String, default: 'Completed', trim: true },
    year: { type: String, default: '2025', trim: true },
    color: { type: String, default: '#000080', trim: true },
    icon: { type: String, default: 'computer', trim: true },
    repoUrl: { type: String, default: '', trim: true },
    liveUrl: { type: String, default: '', trim: true },
  },
  { _id: false }
)

const skillItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    level: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
)

const skillCategorySchema = new Schema(
  {
    category: { type: String, required: true, trim: true },
    items: { type: [skillItemSchema], default: [] },
  },
  { _id: false }
)

const portfolioProfileSchema = new Schema(
  {
    slug: {
      type: String,
      default: 'main',
      unique: true,
      trim: true,
    },
    owner: {
      name: { type: String, required: true, trim: true },
      title: { type: String, required: true, trim: true },
      semester: { type: String, default: 'BTech CSE • 2025', trim: true },
      bio: { type: String, required: true, trim: true },
      avatarIcon: { type: String, default: 'portfolio', trim: true },
      stats: { type: [statSchema], default: [] },
      links: {
        email: { type: String, default: '', trim: true },
        github: { type: String, default: '', trim: true },
        linkedin: { type: String, default: '', trim: true },
        website: { type: String, default: '', trim: true },
        twitter: { type: String, default: '', trim: true },
      },
    },
    projects: { type: [projectSchema], default: [] },
    skills: { type: [skillCategorySchema], default: [] },
  },
  {
    timestamps: true,
  }
)

const PortfolioProfile = mongoose.model('PortfolioProfile', portfolioProfileSchema)
export default PortfolioProfile
