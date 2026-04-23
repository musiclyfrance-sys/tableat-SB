'use server'

import { createAdminClient } from '@/lib/supabase/server'

const BUCKET = 'menu-photos'

async function ensureBucket(admin: any) {
  const { data: buckets } = await admin.storage.listBuckets()
  const exists = (buckets ?? []).some((b: any) => b.name === BUCKET)
  if (!exists) {
    await admin.storage.createBucket(BUCKET, { public: true })
  }
}

/**
 * Upload a photo (dish or category) to Supabase Storage.
 * Internal helper used by uploadDishPhotoAction + uploadCategoryPhotoAction.
 * Returns the public URL string, or null on failure.
 */
async function uploadPhoto(file: File, folder: 'dishes' | 'categories'): Promise<string | null> {
  const admin = createAdminClient() as any
  await ensureBucket(admin)

  const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase()
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error } = await admin.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: file.type,
    upsert: false,
  })

  if (error) {
    console.error(`upload ${folder} photo error:`, error.message)
    return null
  }

  const { data: urlData } = admin.storage.from(BUCKET).getPublicUrl(path)
  return urlData?.publicUrl ?? null
}

/**
 * Upload a dish photo to Supabase Storage.
 * Expects a FormData with a "file" field.
 */
export async function uploadDishPhotoAction(formData: FormData): Promise<string | null> {
  const file = formData.get('file') as File | null
  if (!file) return null
  return uploadPhoto(file, 'dishes')
}

/**
 * Upload a category (section) photo to Supabase Storage.
 * Expects a FormData with a "file" field. Used to replace the emoji picker.
 */
export async function uploadCategoryPhotoAction(formData: FormData): Promise<string | null> {
  const file = formData.get('file') as File | null
  if (!file) return null
  return uploadPhoto(file, 'categories')
}
