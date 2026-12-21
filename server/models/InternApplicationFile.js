const mongoose = require('mongoose');

const internApplicationFileSchema = new mongoose.Schema(
  {
    applicationId: {
      type: String,
      required: true,
      index: true
    },
    fileType: {
      type: String,
      enum: ['resume', 'certificates'],
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    mimeType: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    },
    data: {
      type: Buffer,
      required: true
    }
  },
  {
    timestamps: true
  }
);

internApplicationFileSchema.index({ applicationId: 1, fileType: 1 }, { unique: true });

module.exports = mongoose.model('InternApplicationFile', internApplicationFileSchema);
