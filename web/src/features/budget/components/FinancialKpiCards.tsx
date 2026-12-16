'use client';

import React from 'react';
import {
  CreditCard,
  Calendar,
} from 'lucide-react';
import { VietnamesePagodaIllustration } from './VietnamesePagodaIllustration';
import type { TripExpenseSummary, TripMember } from '../types';
import styles from '../treasury.module.css';

interface FinancialKpiCardsProps {
  summary: TripExpenseSummary;
  memberCount: number;
  currentUserId?: string;
  members?: TripMember[];
  tripTitle?: string;
  tripDates?: string;
}

export function FinancialKpiCards({
  summary,
  tripDates = 'Chưa thiết lập ngày',
}: FinancialKpiCardsProps) {
  const budget = Number(summary.budgetTotal) || 0;
  const spent = Number(summary.totalSpent) || 0;
  const remaining = budget > 0 ? budget - spent : 0;

  const spentPct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(Math.abs(Math.round(val))) + ' đ';
  };

  return (
    <div className={styles.vistaCardBudget}>
      {/* ─── CARD HEADER ─── */}
      <div className={styles.vistaCardHeader}>
        <div className={styles.vistaCardTitleGroup}>
          <div className={styles.vistaCardIconCircle}>
            <CreditCard size={15} color="#0284C7" />
          </div>
          <h2 className={styles.vistaCardTitle}>Ngân sách chuyến đi</h2>
        </div>

        <div className={styles.vistaCardDateBadge}>
          <Calendar size={13} color="#64748B" />
          <span>{tripDates}</span>
        </div>
      </div>

      {/* ─── MAIN HERO AMOUNT ─── */}
      <div className={styles.vistaBudgetHeroAmount}>
        {formatVnd(budget)}
      </div>

      {/* ─── THIN PROGRESS BAR ─── */}
      <div className={styles.vistaProgressBarWrapper}>
        <div className={styles.vistaProgressBarTrack}>
          <div
            className={styles.vistaProgressBarFill}
            style={{ width: `${Math.max(0, spentPct)}%` }}
          />
        </div>
        <span className={styles.vistaProgressPctText}>{spentPct}%</span>
      </div>

      {/* ─── 3 STATS COLUMNS ─── */}
      <div className={styles.vistaBudgetStatsRow}>
        <div
          className={styles.vistaBudgetStatItem}
          style={{ background: '#EFF6FF', border: '1px solid #DBEAFE' }}
        >
          <span className={styles.vistaBudgetStatLabel} style={{ color: '#1E40AF' }}>Đã chi</span>
          <strong className={styles.vistaBudgetStatValue} style={{ color: '#103B5C' }}>{formatVnd(spent)}</strong>
        </div>

        <div
          className={styles.vistaBudgetStatItem}
          style={{
            background: remaining >= 0 ? '#ECFDF5' : '#FEF2F2',
            border: `1px solid ${remaining >= 0 ? '#A7F3D0' : '#FECACA'}`,
          }}
        >
          <span
            className={styles.vistaBudgetStatLabel}
            style={{ color: remaining >= 0 ? '#047857' : '#B91C1C' }}
          >
            Còn lại
          </span>
          <strong
            className={styles.vistaBudgetStatValue}
            style={{ color: remaining >= 0 ? '#065F46' : '#DC2626' }}
          >
            {remaining < 0 ? `-${formatVnd(remaining)}` : formatVnd(remaining)}
          </strong>
        </div>

        <div
          className={styles.vistaBudgetStatItem}
          style={{ background: '#F8FAFC', border: '1px solid #E2E8F0' }}
        >
          <span className={styles.vistaBudgetStatLabel}>Dự toán</span>
          <strong className={styles.vistaBudgetStatValue}>{formatVnd(budget)}</strong>
        </div>
      </div>

      {/* ─── VIETNAMESE PAGODA WATERMARK ─── */}
      <div className={styles.vistaBudgetPagodaWatermark}>
        <VietnamesePagodaIllustration
          width={240}
          height={180}
          color="#0284c7"
          accentColor="#bae6fd"
        />
      </div>

    </div>
  );
}
