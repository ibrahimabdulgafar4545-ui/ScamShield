import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      select: false,
    },
    googleId: {
      type: String,
      default: null,
      select: false,
      index: {
        unique: true,
        sparse: true,
      },
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    avatar: {
      type: String,
      default: null,
    },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  plan: {
    type: String,
    enum: ['free', 'pro', 'admin'],
    default: 'free',
  },
    role: {
      type: String,
      enum: ['user', 'admin', 'moderator', 'support', 'content_manager'],
      default: 'user',
    },
    permissions: {
      users: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      reports: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      articles: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      notifications: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      analytics: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      settings: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      audit: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      ai: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
      roles: { type: String, enum: ['none', 'read', 'write', 'admin'], default: 'none' },
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    suspendReason: {
      type: String,
      default: null,
    },
    lastActive: {
      type: Date,
      default: null,
    },
    emailVerificationCode: {
      type: String,
      default: null,
      select: false,
    },
    emailVerificationCodeExpires: {
      type: Date,
      default: null,
      select: false,
    },
    passwordResetToken: {
      type: String,
      default: null,
    },
    passwordResetExpires: {
      type: Date,
      default: null,
    },
    securityScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    safetyScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    learningProgress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    achievements: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Achievement',
      },
    ],
    notifications: {
      type: Boolean,
      default: true,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorSecret: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', function (next) {
  const OLD_PLAN_MAP = { premium: 'free', business: 'free' };
  if (OLD_PLAN_MAP[this.plan]) this.plan = OLD_PLAN_MAP[this.plan];
  next();
});

userSchema.methods.toSanitizedJSON = function () {
  const obj = this.toObject();
  obj.id = obj._id?.toString();
  delete obj.password;
  delete obj.googleId;
  delete obj.emailVerificationCode;
  delete obj.emailVerificationCodeExpires;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.twoFactorSecret;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);

export default User;
