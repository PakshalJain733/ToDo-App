const mongoose = require('mongoose');

const focusSessionSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    taskTitle: {
      type: String,
      trim: true,
      maxlength: 160,
      default: '',
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 1,
      max: 180,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.owner = ret.owner ? ret.owner.toString() : ret.owner;
        ret.task = ret.task ? ret.task.toString() : null;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

focusSessionSchema.index({ owner: 1, completedAt: -1 });

const FocusSession = mongoose.model('FocusSession', focusSessionSchema);

module.exports = FocusSession;
