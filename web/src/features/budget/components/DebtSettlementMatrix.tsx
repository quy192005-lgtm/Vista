'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Scale,
  CheckCircle2,
  X,
  UserPlus,
  ArrowRight,
} from 'lucide-react';
import type { TripExpenseSummary, TripMember } from '../types';
import styles from '../treasury.module.css';

interface DebtSettlementMatrixProps {
  summary: TripExpenseSummary;
  members: TripMember[];
  currentUserId?: string;
  onAddMember?: (name: string) => void;
  onSettleAll?: () => Promise<void> | void;
}

export function DebtSettlementMatrix({
  summary,
  members,
  currentUserId = 'u-me',
  onAddMember,
  onSettleAll,
}: DebtSettlementMatrixProps) {
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [showSettleConfirmModal, setShowSettleConfirmModal] = useState(false);
  const [isSettlingAll, setIsSettlingAll] = useState(false);

  const memberMap = new Map<string, TripMember>();
  members.forEach((m) => memberMap.set(m.userId, m));

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(Math.abs(Math.round(val))) + ' đ';
  };

  const getMemberDisplayName = (userId: string) => {
    const mem = memberMap.get(userId);
    if (!mem) return 'Thành viên';
    if (userId === currentUserId) return `${mem.displayName} (Bạn)`;
    return mem.displayName;
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    if (onAddMember) {
      onAddMember(newMemberName.trim());
    }
    setNewMemberName('');
    setShowAddMemberModal(false);
  };

  const deltas = summary.settlementDeltas || {};
  const hasTransfers = summary.suggestedTransfers && summary.suggestedTransfers.length > 0;

  // Avatar colors matching Reference Design
  const avatarColors = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899'];

  return (
    <div className={styles.vistaCardSettlement}>
      {/* ─── CARD HEADER ─── */}
      <div className={styles.vistaCardHeader}>
        <div className={styles.vistaCardTitleGroup}>
          <div className={styles.vistaCardIconCircle}>
            <Scale size={15} color="#0284C7" />
          </div>
          <h2 className={styles.vistaCardTitle}>Đối soát công nợ</h2>
        </div>

        {onAddMember && <button
          type="button"
          className={styles.vistaCardLinkAction}
          onClick={() => setShowAddMemberModal(true)}
          title="Thêm thành viên vào sổ quỹ"
        >
          <span>Xem chi tiết</span>
          <ArrowRight size={13} />
        </button>}
      </div>

      {/* ─── SETTLEMENT TABLE ─── */}
      <div className={styles.vistaSettlementTableWrapper}>
        <table className={styles.vistaSettlementTable}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', width: '50%' }}>Thành viên</th>
              <th style={{ textAlign: 'right', width: '25%' }}>Đã thanh toán</th>
              <th style={{ textAlign: 'right', width: '25%' }}>Cần thanh toán</th>
            </tr>
          </thead>
          <tbody>
            {members.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ textAlign: 'center', padding: '16px', color: '#64748B' }}>
                  Chưa có thành viên nào
                </td>
              </tr>
            ) : (
              members.map((member, idx) => {
                const delta = deltas[member.userId] !== undefined ? deltas[member.userId] : 0;
                const paid = delta > 0 ? delta : 0;
                const owed = delta < 0 ? Math.abs(delta) : 0;
                const initial = member.displayName ? member.displayName.charAt(0).toUpperCase() : 'U';
                const avatarBg = avatarColors[idx % avatarColors.length];

                return (
                  <tr key={member.userId}>
                    <td>
                      <div className={styles.vistaMemberCell}>
                        <div
                          className={styles.vistaMemberAvatar}
                          style={{ background: avatarBg }}
                        >
                          {initial}
                        </div>
                        <span className={styles.vistaMemberName}>
                          {member.displayName.includes('(')
                            ? member.displayName
                            : `${member.displayName} ${member.role === 'OWNER' || idx === 0 ? '(Owner)' : '(Member)'}`}
                        </span>
                      </div>
                    </td>

                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#0F172A' }}>
                      {formatVnd(paid)}
                    </td>

                    <td style={{ textAlign: 'right', fontWeight: 600, color: owed > 0 ? '#DC2626' : '#0F172A' }}>
                      {formatVnd(owed)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ─── BOTTOM SETTLEMENT STATUS STRIP ─── */}
      {!hasTransfers ? (
        <div className={styles.vistaSettledAlertPill}>
          <CheckCircle2 size={15} color="#059669" />
          <span>Tất cả đã được quyết toán!</span>
        </div>
      ) : (
        <div className={styles.vistaPendingTransfersList}>
          {summary.suggestedTransfers!.map((t, idx) => {
            const fromName = getMemberDisplayName(t.fromUserId);
            const toName = getMemberDisplayName(t.toUserId);
            return (
              <div key={idx} className={styles.vistaTransferItem}>
                <span className={styles.vistaTransferNames}>
                  <strong>{fromName}</strong> trả <strong>{toName}</strong>: {formatVnd(t.amount)}
                </span>
                <span className={styles.vistaTransferBadge}>Chưa trả</span>
              </div>
            );
          })}
          {onSettleAll && (
            <div style={{ marginTop: '14px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                id="btn-settle-all-debts"
                onClick={() => setShowSettleConfirmModal(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  background: 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                  color: '#FFFFFF',
                  border: '1px solid #047857',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '13.5px',
                  cursor: 'pointer',
                  boxShadow: '0 2px 0 #047857, 0 6px 14px rgba(5, 150, 105, 0.24)',
                  transition: 'transform 0.12s ease, box-shadow 0.12s ease, filter 0.15s ease',
                }}
              >
                <CheckCircle2 size={16} strokeWidth={2.25} />
                <span>Quyết toán toàn bộ</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ─── SETTLE ALL CONFIRMATION MODAL ─── */}
      {showSettleConfirmModal &&
        onSettleAll &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(15, 23, 42, 0.56)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
            onClick={() => !isSettlingAll && setShowSettleConfirmModal(false)}
          >
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: '18px',
                maxWidth: '480px',
                width: '100%',
                maxHeight: '88vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 24px 60px rgba(15, 23, 42, 0.32)',
                border: '1px solid #E2E8F0',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '16px 20px',
                  background: 'linear-gradient(135deg, #103B5C 0%, #1675B9 100%)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '9px',
                      background: 'rgba(255, 255, 255, 0.18)',
                      color: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={17} />
                  </span>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
                    Chi tiết quyết toán toàn bộ
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={isSettlingAll}
                  onClick={() => setShowSettleConfirmModal(false)}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.25)',
                    background: 'rgba(255, 255, 255, 0.14)',
                    color: '#FFFFFF',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={15} />
                </button>
              </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px', background: '#F3F8FC' }}>
              {/* Summary Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: '10px',
                }}
              >
                <div style={{ padding: '11px 12px', borderRadius: '11px', background: '#FFFFFF', border: '1px solid #D5E2EE' }}>
                  <div style={{ fontSize: '11.5px', color: '#475569', fontWeight: 600 }}>Tổng chi đoàn</div>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#103B5C', marginTop: '3px' }}>
                    {formatVnd(summary.totalSpent || 0)}
                  </div>
                </div>
                <div style={{ padding: '11px 12px', borderRadius: '11px', background: '#FFFFFF', border: '1px solid #D5E2EE' }}>
                  <div style={{ fontSize: '11.5px', color: '#475569', fontWeight: 600 }}>Số khoản cần trả</div>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#1675B9', marginTop: '3px' }}>
                    {(summary.suggestedTransfers || []).length} giao dịch
                  </div>
                </div>
                <div style={{ padding: '11px 12px', borderRadius: '11px', background: '#ECFDF5', border: '1px solid #A7F3D0' }}>
                  <div style={{ fontSize: '11.5px', color: '#047857', fontWeight: 600 }}>Tổng tất toán</div>
                  <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#059669', marginTop: '3px' }}>
                    {formatVnd(
                      (summary.suggestedTransfers || []).reduce((sum, t) => sum + (Number(t.amount) || 0), 0),
                    )}
                  </div>
                </div>
              </div>

              {/* Transfer Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '220px', overflowY: 'auto' }}>
                {(summary.suggestedTransfers || []).map((t, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #D5E2EE',
                      background: '#FFFFFF',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <strong style={{ color: '#B91C1C' }}>{getMemberDisplayName(t.fromUserId)}</strong>
                      <ArrowRight size={13} color="#64748B" />
                      <strong style={{ color: '#047857' }}>{getMemberDisplayName(t.toUserId)}</strong>
                    </div>
                    <strong style={{ color: '#103B5C', whiteSpace: 'nowrap', background: '#EFF6FF', padding: '3px 8px', borderRadius: '6px' }}>
                      {formatVnd(t.amount)}
                    </strong>
                  </div>
                ))}
              </div>

              {/* Confirmation Prompt */}
              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: '10px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  fontSize: '13px',
                  color: '#065F46',
                  lineHeight: 1.45,
                }}
              >
                Bạn có chắc chắn muốn xác nhận <strong>quyết toán toàn bộ</strong> các khoản nợ trên không? Sau khi xác nhận, tất cả khoản chia sẽ chuyển sang trạng thái đã tất toán.
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '2px' }}>
                <button
                  type="button"
                  disabled={isSettlingAll}
                  onClick={() => setShowSettleConfirmModal(false)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: '9px',
                    border: '1px solid #CBD5E1',
                    background: '#FFFFFF',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  id="btn-confirm-settle-all-modal"
                  disabled={isSettlingAll}
                  onClick={async () => {
                    setIsSettlingAll(true);
                    try {
                      await onSettleAll();
                      setShowSettleConfirmModal(false);
                    } finally {
                      setIsSettlingAll(false);
                    }
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: '1px solid #047857',
                    background: 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: isSettlingAll ? 'wait' : 'pointer',
                    boxShadow: '0 2px 0 #047857',
                  }}
                >
                  <CheckCircle2 size={15} />
                  <span>{isSettlingAll ? 'Đang quyết toán...' : 'Xác nhận quyết toán toàn bộ'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
          document.body,
        )}

      {/* ─── ADD MEMBER MODAL ─── */}
      {showAddMemberModal && onAddMember && (
        <div className={styles.saasModalOverlay} onClick={() => setShowAddMemberModal(false)}>
          <div className={styles.saasModalCard} style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.saasModalHeader}>
              <h3 className={styles.saasModalTitle}>Chi Tiết Công Nợ & Thành Viên</h3>
              <button
                type="button"
                className={styles.saasModalCloseBtn}
                onClick={() => setShowAddMemberModal(false)}
              >
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleAddMemberSubmit} style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label className={styles.saasFormLabel}>Thêm thành viên mới vào đoàn:</label>
                <input
                  type="text"
                  className={styles.saasInput}
                  placeholder="Nhập tên người bạn đồng hành..."
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  className={styles.saasBtnSecondary}
                  onClick={() => setShowAddMemberModal(false)}
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className={styles.vistaBtnPrimary}
                  disabled={!newMemberName.trim()}
                >
                  <UserPlus size={13} />
                  <span>Thêm ngay</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
