import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif']);

function inferExtension(file: File): string {
  const fromName = (file.name.split('.').pop() || '').toLowerCase();
  if (ALLOWED_EXTENSIONS.has(fromName)) return fromName;
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  if (file.type === 'image/gif') return 'gif';
  return 'jpg';
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'Vui lòng chọn file ảnh hóa đơn.' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Chỉ hỗ trợ tải lên tệp hình ảnh (JPG, PNG, WEBP).' }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Ảnh hóa đơn vượt quá dung lượng tối đa 10MB.' }, { status: 400 });
    }

    const ext = inferExtension(file);
    const filename = `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    // 1. Try Supabase Storage first if configured
    const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, '');
    const bucket = (process.env.NEXT_PUBLIC_STORAGE_BUCKET || 'vista-media').trim();
    const supabaseKey = (
      process.env.SUPABASE_SECRET_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      ''
    ).trim();

    if (supabaseUrl && supabaseKey) {
      const storagePath = `receipts/${filename}`;
      try {
        const uploadRes = await fetch(
          `${supabaseUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${supabaseKey}`,
              apikey: supabaseKey,
              'Content-Type': file.type || 'image/jpeg',
              'x-upsert': 'true',
            },
            body: buffer,
          },
        );
        if (uploadRes.ok) {
          const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${storagePath}`;
          return NextResponse.json({
            success: true,
            url: publicUrl,
            storage: 'supabase',
          });
        }
      } catch {
        // Fall through to local public/uploads persistence
      }
    }

    // 2. Fallback: persist locally under public/uploads/receipts
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'receipts');
    fs.mkdirSync(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/receipts/${filename}`,
      storage: 'local',
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Không thể tải ảnh hóa đơn lên.' },
      { status: 500 },
    );
  }
}
