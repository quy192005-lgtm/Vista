-- Support receipt/bill attachment image URL on trip expenses
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS receipt_url TEXT;
