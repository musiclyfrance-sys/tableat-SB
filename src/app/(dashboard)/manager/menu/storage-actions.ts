'use server'

import { createAdminClient } from '@/lib/supabase/server'

const BUCKET = 'menu-photos'

/**
 * Upload a dish photo to Supabase Storage.
 * Expects a FormData with a "file" field.
 * Returns the public URL string, or null on failure.
 */
export async function uploadDishPhotoAction(formData: FormData): Promise<string | null> {
  const file = formData.get('file') as File | null
  if (!file) return null

  const admin = createAdminClient() as any

  // Ensure the bucket exists with public access
  const { data: buckets } = await admin.storage.listBuckets()
  const exists = (buckets ?? []).some((b: any) => b.name === BUCKET)
  if (!exists) {
    await admin.storage.createBucket(BUCKET, { public: true })
  }

  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `dishes/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

  const arrayBuffer = await file.arrayBuffer()
  const { error } = await admin.storage.from(BUCKET).upload(path, arrayBuffer, {
    contentType: file.type,
    upsert: false,
  })

  if (error) {
    console.error('uploadDishPhotoAction error:', error.message)
    return null
  }

  const { data: urlData } = admin.storage.from(BUCKET).getPublicUrl(path)
  return urlData?.publicUrl ?? null
}
