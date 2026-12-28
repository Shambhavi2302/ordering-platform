import {
  InternalServerErrorException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor(configService: ConfigService) {
    cloudinary.config({
      cloud_name: configService.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: configService.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: configService.getOrThrow<string>('CLOUDINARY_API_SECRET'),
      secure: true,
    });
  }

  async uploadMenuImage(image: Buffer): Promise<string> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'ordering-platform/menu',
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        },
        (error, result) => {
          if (error) {
            this.logUploadError(error);
            reject(
              new InternalServerErrorException(
                'Failed to upload menu image to Cloudinary',
                { cause: error },
              ),
            );
            return;
          }

          if (!result?.secure_url) {
            reject(
              new InternalServerErrorException(
                'Cloudinary did not return a secure image URL',
              ),
            );
            return;
          }

          resolve(result.secure_url);
        },
      );

      uploadStream.end(image);
    });
  }

  async uploadMenuImageFromUrl(imageUrl: string): Promise<string> {
    try {
      const result = await cloudinary.uploader.upload(imageUrl, {
        folder: 'ordering-platform/menu',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      });

      if (!result.secure_url) {
        throw new InternalServerErrorException(
          'Cloudinary did not return a secure image URL',
        );
      }

      return result.secure_url;
    } catch (error: unknown) {
      this.logUploadError(error);
      throw new InternalServerErrorException(
        'Failed to upload menu image from URL to Cloudinary',
        { cause: error instanceof Error ? error : undefined },
      );
    }
  }

  private logUploadError(error: unknown): void {
    if (typeof error === 'object' && error !== null) {
      const httpCode =
        'http_code' in error && typeof error.http_code === 'number'
          ? `HTTP ${error.http_code}, `
          : '';
      const name =
        'name' in error && typeof error.name === 'string'
          ? `${error.name}: `
          : '';
      const message =
        'message' in error && typeof error.message === 'string'
          ? error.message
          : JSON.stringify(error);
      this.logger.error(
        `Cloudinary upload failed (${httpCode}${name}${message})`,
      );
      return;
    }

    this.logger.error(`Cloudinary upload failed: ${String(error)}`);
  }
}
