import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import type { DatabaseAdapter } from '../database/adapter'

export interface R2Config {
  accessKeyId: string
  secretAccessKey: string
  bucket: string
  endpoint: string
  publicUrl?: string
}

export interface UploadResult {
  key: string
  url: string
  size: number
  contentType: string
}

export class R2Storage {
  private client: S3Client
  private config: R2Config
  private bucket: string

  constructor(config: R2Config) {
    this.config = config
    this.bucket = config.bucket
    
    this.client = new S3Client({
      region: 'auto',
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    })
  }

  async uploadFile(
    key: string, 
    buffer: ArrayBuffer | Buffer | Uint8Array, 
    contentType: string,
    metadata?: Record<string, string>
  ): Promise<UploadResult> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      Metadata: metadata || {}
    })

    try {
      await this.client.send(command)
      
      const url = this.config.publicUrl 
        ? `${this.config.publicUrl}/${key}`
        : `https://${this.bucket}.${this.config.endpoint.replace('https://', '')}/${key}`

      return {
        key,
        url,
        size: buffer.byteLength || buffer.length,
        contentType
      }
    } catch (error) {
      throw new Error(`Failed to upload file to R2: ${error.message}`)
    }
  }

  async getSignedDownloadUrl(key: string, expiresIn: number = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key
    })

    try {
      const url = await getSignedUrl(this.client, command, { expiresIn })
      return url
    } catch (error) {
      throw new Error(`Failed to generate signed URL: ${error.message}`)
    }
  }

  async deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: key
    })

    try {
      await this.client.send(command)
    } catch (error) {
      throw new Error(`Failed to delete file from R2: ${error.message}`)
    }
  }

  generateKey(prefix: string, filename: string): string {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2)
    const extension = filename.split('.').pop()
    return `${prefix}/${timestamp}-${random}.${extension}`
  }

  generateProductKey(productId: number, filename: string): string {
    return this.generateKey(`products/${productId}`, filename)
  }

  generateUserKey(userId: number, filename: string): string {
    return this.generateKey(`users/${userId}`, filename)
  }
}

// Factory function to create R2 storage instance
export function createR2Storage(): R2Storage {
  const config = useRuntimeConfig()
  
  if (!config.r2AccessKeyId || !config.r2SecretAccessKey || !config.r2Bucket || !config.r2Endpoint) {
    throw new Error('R2 configuration is missing. Please check environment variables.')
  }

  return new R2Storage({
    accessKeyId: config.r2AccessKeyId,
    secretAccessKey: config.r2SecretAccessKey,
    bucket: config.r2Bucket,
    endpoint: config.r2Endpoint,
    publicUrl: config.public.r2PublicUrl
  })
}

// Database functions to track file uploads
export async function createDownloadLink(
  db: DatabaseAdapter,
  orderItemId: number,
  userId: number,
  productId: number,
  signedUrl: string,
  maxDownloads: number = 3
): Promise<number> {
  const expiresAt = Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
  
  const result = await db
    .prepare(`
      INSERT INTO download_links (order_item_id, user_id, product_id, signed_url, expires_at, max_downloads)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .bind(orderItemId, userId, productId, signedUrl, expiresAt, maxDownloads)
    .run()

  return result.meta?.lastInsertRowid as number
}

export async function getDownloadLink(
  db: DatabaseAdapter,
  linkId: number,
  userId: number
): Promise<any> {
  return await db
    .prepare(`
      SELECT * FROM download_links 
      WHERE id = ? AND user_id = ? AND expires_at > ? AND download_count < max_downloads
    `)
    .bind(linkId, userId, Math.floor(Date.now() / 1000))
    .first()
}

export async function incrementDownloadCount(
  db: DatabaseAdapter,
  linkId: number
): Promise<void> {
  await db
    .prepare(`
      UPDATE download_links 
      SET download_count = download_count + 1 
      WHERE id = ?
    `)
    .bind(linkId)
    .run()
}