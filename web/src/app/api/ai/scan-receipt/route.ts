import { NextResponse } from 'next/server';

const ALLOWED_CATEGORIES = new Set(['FOOD', 'TRANSPORT', 'ACCOMMODATION', 'ACTIVITIES', 'OTHER']);

function getGeminiApiKeyPool(): string[] {
  const raw = [
    process.env.GEMINI_API_KEYS || '',
    process.env.GEMINI_API_KEY || '',
    process.env.AI_LOCAL_API_KEY || '',
  ].join(',');
  return Array.from(new Set(raw.split(',').map((k) => k.trim()).filter(Boolean)));
}

function getModelCandidates(): string[] {
  const configured = (process.env.GEMINI_MODEL || '').trim();
  const candidates = [configured, 'gemini-2.5-flash', 'gemini-2.0-flash'].filter(Boolean);
  return Array.from(new Set(candidates));
}

function parseReceiptJson(rawText: string): {
  title?: string;
  amountVnd?: number | null;
  category?: string;
  note?: string;
} | null {
  const trimmed = rawText.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    return JSON.parse(jsonMatch[0]);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    let base64Data = '';
    let mimeType = 'image/jpeg';
    let fileName = 'receipt.jpg';

    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: 'Vui lòng chọn ảnh hóa đơn hợp lệ.' }, { status: 400 });
      }
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: 'Ảnh hóa đơn quá lớn (tối đa 10MB).' }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      base64Data = buffer.toString('base64');
      mimeType = file.type || 'image/jpeg';
      fileName = file.name || 'receipt.jpg';
    } else {
      const body = await request.json();
      base64Data = String(body.imageBase64 || '').replace(/^data:[^;]+;base64,/, '');
      mimeType = String(body.mimeType || 'image/jpeg');
      fileName = String(body.fileName || 'receipt.jpg');
    }

    if (!base64Data) {
      return NextResponse.json({ error: 'Không nhận được dữ liệu ảnh.' }, { status: 400 });
    }

    const keys = getGeminiApiKeyPool();
    if (keys.length === 0) {
      return NextResponse.json(
        { error: 'Chưa cấu hình GEMINI_API_KEY để quét hóa đơn.' },
        { status: 503 },
      );
    }

    const prompt = [
      'Hãy đọc chính xác ảnh hóa đơn / biên lai thanh toán tiếng Việt hoặc tiếng Anh này.',
      'Trả về DUY NHẤT một JSON object hợp lệ với các trường:',
      '{',
      '  "title": "Tên cửa hàng/quán/dịch vụ ngắn gọn (ưu tiên tên thương hiệu trên đầu hóa đơn, VD: Trà sữa Tea & Boba)",',
      '  "amountVnd": 174000,',
      '  "category": "FOOD | TRANSPORT | ACCOMMODATION | ACTIVITIES | OTHER",',
      '  "note": "Tóm tắt ngắn các món chính và ngày giờ trên bill nếu đọc được"',
      '}',
      'Quy tắc bắt buộc:',
      '- amountVnd phải là SỐ NGUYÊN (VNĐ) của TỔNG TIỀN thanh toán cuối cùng (TỔNG TIỀN / Tổng cộng / Total). KHÔNG lấy tiền khách đưa (Khách đưa) hoặc tiền thừa (Tiền thối lại). Nếu không đọc rõ tổng tiền, đặt null.',
      '- Không tự bịa số liệu hoặc tên cửa hàng nếu ảnh không phải hóa đơn.',
    ].join('\n');

    const models = getModelCandidates();
    let lastError = 'Không thể kết nối dịch vụ AI nhận diện hóa đơn.';

    for (const apiKey of keys) {
      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Data,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: 'application/json',
              },
            }),
          });

          if (!res.ok) {
            lastError = `Gemini API (${model}) trả mã ${res.status}`;
            continue;
          }

          const data = await res.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = parseReceiptJson(rawText);
          if (!parsed) {
            lastError = 'Không đọc được nội dung JSON từ hóa đơn.';
            continue;
          }

          const amountVnd =
            typeof parsed.amountVnd === 'number' && Number.isFinite(parsed.amountVnd) && parsed.amountVnd > 0
              ? Math.round(parsed.amountVnd)
              : null;
          const category =
            typeof parsed.category === 'string' && ALLOWED_CATEGORIES.has(parsed.category.toUpperCase())
              ? parsed.category.toUpperCase()
              : 'OTHER';
          const title = typeof parsed.title === 'string' ? parsed.title.trim() : '';
          const note = typeof parsed.note === 'string' ? parsed.note.trim() : '';

          return NextResponse.json({
            success: true,
            title,
            amountVnd,
            category,
            note: note ? `${note} (${fileName})` : `Quét từ: ${fileName}`,
            model,
          });
        } catch (err: any) {
          lastError = err?.message || lastError;
        }
      }
    }

    return NextResponse.json({ error: lastError }, { status: 502 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Lỗi xử lý ảnh hóa đơn.' },
      { status: 500 },
    );
  }
}
