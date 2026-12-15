'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { submitDestinationRequest } from '@/services/destinationRequestApi';

interface InitialDestinationData {
  id: string;
  name: string;
  province?: string;
  category?: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  priceMin?: number | null;
  priceMax?: number | null;
  sourceUrl?: string | null;
  imageUrl?: string | null;
}

interface DestinationRequestModalProps {
  mode: 'CREATE' | 'UPDATE';
  initialDestination?: InitialDestinationData | null;
  defaultProvince?: string;
  defaultCoords?: { latitude: number; longitude: number } | null;
  onClose: () => void;
  onSuccess?: (message: string) => void;
}

export function DestinationRequestModal({
  mode,
  initialDestination,
  defaultProvince = 'Đà Nẵng',
  defaultCoords,
  onClose,
  onSuccess,
}: DestinationRequestModalProps) {
  const [name, setName] = useState(initialDestination?.name ?? '');
  const [provinceName, setProvinceName] = useState(
    initialDestination?.province ?? defaultProvince,
  );
  const [categoryName, setCategoryName] = useState(
    initialDestination?.category ?? 'Cảnh quan',
  );
  const [description, setDescription] = useState(initialDestination?.description ?? '');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(
    initialDestination?.latitude != null
      ? String(initialDestination.latitude)
      : defaultCoords
        ? String(defaultCoords.latitude)
        : '16.054400',
  );
  const [longitude, setLongitude] = useState(
    initialDestination?.longitude != null
      ? String(initialDestination.longitude)
      : defaultCoords
        ? String(defaultCoords.longitude)
        : '108.202200',
  );
  const [priceMin, setPriceMin] = useState(
    initialDestination?.priceMin != null ? String(initialDestination.priceMin) : '',
  );
  const [priceMax, setPriceMax] = useState(
    initialDestination?.priceMax != null ? String(initialDestination.priceMax) : '',
  );
  const [imageUrl, setImageUrl] = useState(initialDestination?.imageUrl ?? '');
  const [sourceUrl, setSourceUrl] = useState(initialDestination?.sourceUrl ?? '');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needAuth, setNeedAuth] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('vista_token') || localStorage.getItem('vista_access_token')
        : null;
    if (!token) {
      setNeedAuth(true);
      setError('Vui lòng đăng nhập để gửi đề xuất cho quản trị viên.');
      return;
    }

    const latNum = latitude.trim() ? Number(latitude) : null;
    const lngNum = longitude.trim() ? Number(longitude) : null;
    const minNum = priceMin.trim() ? Number(priceMin) : null;
    const maxNum = priceMax.trim() ? Number(priceMax) : null;

    if (mode === 'CREATE') {
      if (!name.trim() || !provinceName.trim()) {
        setError('Vui lòng nhập đầy đủ tên địa điểm và tỉnh/thành.');
        return;
      }
      if (latNum == null || Number.isNaN(latNum) || lngNum == null || Number.isNaN(lngNum)) {
        setError('Tọa độ GPS không hợp lệ.');
        return;
      }
    }

    if (latNum != null && (latNum < -90 || latNum > 90)) {
      setError('Vĩ độ phải nằm trong khoảng [-90, 90].');
      return;
    }
    if (lngNum != null && (lngNum < -180 || lngNum > 180)) {
      setError('Kinh độ phải nằm trong khoảng [-180, 180].');
      return;
    }
    if (minNum != null && minNum < 0) {
      setError('Giá vé tối thiểu không được âm.');
      return;
    }
    if (minNum != null && maxNum != null && maxNum < minNum) {
      setError('Giá vé tối đa phải lớn hơn hoặc bằng giá vé tối thiểu.');
      return;
    }

    try {
      setSubmitting(true);
      await submitDestinationRequest({
        requestType: mode,
        targetDestinationId: mode === 'UPDATE' ? initialDestination?.id ?? null : null,
        name: name.trim() || null,
        provinceName: provinceName.trim() || null,
        categoryName: categoryName.trim() || null,
        description: description.trim() || null,
        address: address.trim() || null,
        latitude: latNum,
        longitude: lngNum,
        priceMin: minNum,
        priceMax: maxNum,
        imageUrls: imageUrl.trim() ? [imageUrl.trim()] : null,
        sourceUrl: sourceUrl.trim() || null,
        note: note.trim() || null,
      });
      onSuccess?.(
        mode === 'CREATE'
          ? 'Đã gửi đề xuất thêm địa điểm! Quản trị viên sẽ kiểm duyệt sớm.'
          : 'Đã gửi yêu cầu cập nhật thông tin địa điểm!',
      );
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể gửi yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onClick={() => !submitting && onClose()}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 620,
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: 16,
          overflow: 'hidden',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
          color: '#0f172a',
          fontFamily: "var(--font-sans, 'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif)",
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        {/* Sticky Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            padding: '18px 24px 16px',
            borderBottom: '1px solid #f1f5f9',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: '#f0f9ff',
                border: '1px solid #bae6fd',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 700, color: '#0f172a', letterSpacing: '-0.015em', lineHeight: 1.3 }}>
                {mode === 'CREATE' ? 'Đề xuất địa điểm mới' : 'Đề xuất cập nhật thông tin'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: 12.5, fontWeight: 400, color: '#64748b', lineHeight: 1.4 }}>
                {mode === 'CREATE'
                  ? 'Đóng góp địa điểm còn thiếu cho bản đồ VISTA · Kiểm duyệt trước khi hiển thị'
                  : `Đề xuất chỉnh sửa cho "${initialDestination?.name}" · Áp dụng sau khi Admin duyệt`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Đóng"
            style={{
              background: '#ffffff',
              color: '#64748b',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              width: 30,
              height: 30,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 500,
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          id="vista-destination-request-form"
          onSubmit={handleSubmit}
          style={{
            padding: '20px 24px',
            overflowY: 'auto',
            display: 'grid',
            gap: 18,
          }}
        >
          {error && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: 13,
              }}
            >
              {error}{' '}
              {needAuth && (
                <Link href="/login" style={{ color: '#0284c7', fontWeight: 600, textDecoration: 'underline' }}>
                  Đăng nhập ngay →
                </Link>
              )}
            </div>
          )}

          {/* Thông tin cơ bản */}
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={sectionTitleStyle}>Thông tin địa điểm</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={labelStyle}>
                <span>Tên địa điểm {mode === 'CREATE' && <span style={{ color: '#e11d48' }}>*</span>}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required={mode === 'CREATE'}
                  placeholder="VD: Bãi Rạn Nam Ô"
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>Tỉnh / Thành {mode === 'CREATE' && <span style={{ color: '#e11d48' }}>*</span>}</span>
                <input
                  type="text"
                  value={provinceName}
                  onChange={(e) => setProvinceName(e.target.value)}
                  required={mode === 'CREATE'}
                  placeholder="VD: Đà Nẵng"
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={labelStyle}>
              <span>Địa chỉ cụ thể</span>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                style={inputStyle}
              />
            </label>

            <div style={labelStyle}>
              <span>Danh mục</span>
              <input
                type="text"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                placeholder="Chọn nhanh bên dưới hoặc nhập danh mục..."
                style={inputStyle}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                {['Cảnh quan', 'Biển & Đảo', 'Ẩm thực', 'Di tích', 'Cà phê'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryName(cat)}
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      padding: '4px 10px',
                      borderRadius: 999,
                      border: categoryName === cat ? '1px solid #0284c7' : '1px solid #e2e8f0',
                      background: categoryName === cat ? '#f0f9ff' : '#f8fafc',
                      color: categoryName === cat ? '#0369a1' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tọa độ & Giá vé */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14, display: 'grid', gap: 12 }}>
            <div style={{ ...sectionTitleStyle, borderBottom: 'none', paddingBottom: 0 }}>Vị trí & Chi phí tham khảo</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10 }}>
              <label style={labelStyle}>
                <span>Vĩ độ {mode === 'CREATE' && <span style={{ color: '#e11d48' }}>*</span>}</span>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  required={mode === 'CREATE'}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>Kinh độ {mode === 'CREATE' && <span style={{ color: '#e11d48' }}>*</span>}</span>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  required={mode === 'CREATE'}
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>Giá từ (VNĐ)</span>
                <input
                  type="number"
                  min={0}
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  placeholder="0"
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>Giá đến (VNĐ)</span>
                <input
                  type="number"
                  min={0}
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  placeholder="0"
                  style={inputStyle}
                />
              </label>
            </div>
          </div>

          {/* Mô tả & Nguồn */}
          <div style={{ display: 'grid', gap: 12 }}>
            <div style={sectionTitleStyle}>Mô tả & Tư liệu bổ sung</div>
            <label style={labelStyle}>
              <span>Mô tả địa điểm</span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Điểm nổi bật, khung giờ đẹp nhất hoặc lưu ý khi ghé thăm..."
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={labelStyle}>
                <span>Link ảnh minh họa</span>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  style={inputStyle}
                />
              </label>
              <label style={labelStyle}>
                <span>Nguồn tham khảo</span>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://..."
                  style={inputStyle}
                />
              </label>
            </div>

            <label style={labelStyle}>
              <span>Ghi chú gửi kiểm duyệt</span>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  mode === 'CREATE'
                    ? 'Ví dụ: Địa điểm check-in mới ở Sơn Trà...'
                    : 'Ví dụ: Giá vé vừa cập nhật từ tháng này...'
                }
                style={{ ...inputStyle, resize: 'vertical' }}
              />
            </label>
          </div>
        </form>

        {/* Sticky Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            padding: '14px 24px',
            borderTop: '1px solid #f1f5f9',
            background: '#fafbfc',
          }}
        >
          <span style={{ fontSize: 12, color: '#64748b' }}>
            Dữ liệu sẽ được đối chiếu trước khi hiển thị
          </span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '9px 16px',
                borderRadius: 9,
                background: '#ffffff',
                color: '#334155',
                border: '1px solid #cbd5e1',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Hủy
            </button>
            <button
              type="submit"
              form="vista-destination-request-form"
              disabled={submitting}
              style={{
                padding: '9px 20px',
                borderRadius: 9,
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                cursor: submitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 8px rgba(2, 132, 199, 0.25)',
              }}
            >
              {submitting ? 'Đang gửi...' : 'Gửi đề xuất'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: '#0f172a',
  paddingBottom: 6,
  borderBottom: '1px solid #f1f5f9',
};

const labelStyle: React.CSSProperties = {
  display: 'grid',
  gap: 5,
  fontSize: 12.5,
  fontWeight: 500,
  color: '#475569',
  alignContent: 'start',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 11px',
  borderRadius: 8,
  border: '1px solid #cbd5e1',
  background: '#ffffff',
  fontSize: 13.5,
  fontWeight: 400,
  color: '#0f172a',
  boxSizing: 'border-box',
  outline: 'none',
  fontFamily: 'inherit',
};
