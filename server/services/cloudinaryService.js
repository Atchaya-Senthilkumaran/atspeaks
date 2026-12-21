const path = require('path');
const InternApplicationFile = require('../models/InternApplicationFile');

const isCloudinaryConfigured = () => {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
};

const getCloudinaryClient = () => {
  const cloudinary = require('cloudinary').v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
  return cloudinary;
};

const uploadBufferToCloudinary = (buffer, options) => {
  const cloudinary = getCloudinaryClient();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      return resolve(result);
    });
    stream.end(buffer);
  });
};

const saveToMongoDB = async (file, fileType, applicationId) => {
  await InternApplicationFile.findOneAndUpdate(
    { applicationId, fileType },
    {
      applicationId,
      fileType,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      data: file.buffer
    },
    { upsert: true, new: true }
  );

  return {
    url: `mongodb://${applicationId}/${fileType}`,
    publicId: `${applicationId}/${fileType}`,
    storageType: 'mongodb',
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size
  };
};

/**
 * Upload an application file (resume or certificate) to Cloudinary if configured;
 * falls back to MongoDB binary storage so serverless deployments (Vercel) never fail
 * with read-only filesystem errors.
 */
exports.uploadApplicationFile = async (file, folderName, applicationId) => {
  if (!file) return null;
  const fileType = folderName === 'certificates' ? 'certificates' : 'resume';

  if (isCloudinaryConfigured()) {
    try {
      const result = await uploadBufferToCloudinary(file.buffer, {
        folder: `atspeaks/intern-applications/${folderName}`,
        public_id: `${applicationId}-${Date.now()}`,
        resource_type: 'raw',
        access_mode: 'authenticated'
      });

      return {
        url: result.secure_url,
        publicId: result.public_id,
        storageType: 'cloudinary',
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size
      };
    } catch (cloudErr) {
      console.warn(
        '⚠️ Cloudinary upload failed, falling back to MongoDB file storage:',
        cloudErr.message
      );
    }
  }

  return saveToMongoDB(file, fileType, applicationId);
};

/**
 * Retrieve a stored file document from MongoDB.
 */
exports.getMongoStoredFile = async (applicationId, fileType) => {
  return InternApplicationFile.findOne({ applicationId, fileType }).lean();
};

/**
 * Resolve a legacy local file path for authenticated admin download.
 */
exports.getLocalFilePath = (publicId) => {
  const safeRelative = path.normalize(publicId).replace(/^(\.\.(\/|\\|$))+/, '');
  return path.join(__dirname, '..', 'uploads', 'intern-applications', safeRelative);
};

/**
 * Generate a short-lived signed download URL for Cloudinary raw files.
 */
exports.getSignedCloudinaryUrl = (publicId, originalName = '') => {
  if (!isCloudinaryConfigured()) return null;
  const cloudinary = getCloudinaryClient();
  const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 minutes
  const ext = (path.extname(originalName).replace('.', '') || 'pdf').toLowerCase();
  return cloudinary.utils.private_download_url(publicId, ext, {
    resource_type: 'raw',
    type: 'authenticated',
    expires_at: expiresAt
  });
};
