import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
      process.env.CLOUDINARY_API_KEY?.trim() &&
      process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

export function configureCloudinary() {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
}

export async function uploadAsset(
  filePath: string,
  originalName: string,
  resourceType: 'image' | 'video' | 'raw' | 'auto' = 'auto'
): Promise<{ url: string; provider: 'cloudinary' | 'local'; publicId?: string }> {
  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const res = await cloudinary.uploader.upload(filePath, {
      folder: 'trimaan-realestate',
      resource_type: resourceType,
    });
    fs.unlink(filePath, () => {});
    return {
      url: res.secure_url,
      provider: 'cloudinary',
      publicId: res.public_id,
    };
  }

  const fileName = path.basename(filePath);
  return {
    url: `/uploads/${fileName}`,
    provider: 'local',
    publicId: originalName,
  };
}
