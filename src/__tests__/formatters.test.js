import { describe, it, expect } from 'vitest';
import { formatCurrency, formatPercent, safeNum } from '../utils/formatters.js';

describe('formatters', () => {
  describe('formatCurrency', () => {
    it('formats positive numbers correctly', () => {
      expect(formatCurrency(1234.56)).toBe('$1,234.56');
      expect(formatCurrency(1000000)).toBe('$1,000,000.00');
    });

    it('formats negative numbers correctly', () => {
      expect(formatCurrency(-1234.56)).toBe('-$1,234.56');
    });

    it('formats zero correctly', () => {
      expect(formatCurrency(0)).toBe('$0.00');
    });
  });

  describe('formatPercent', () => {
    it('formats decimal rates correctly', () => {
      expect(formatPercent(0.164)).toBe('16.4%');
      expect(formatPercent(0.15)).toBe('15.0%');
    });

    it('formats zero correctly', () => {
      expect(formatPercent(0)).toBe('0.0%');
    });
  });

  describe('safeNum', () => {
    it('returns number for valid numeric input', () => {
      expect(safeNum(42)).toBe(42);
      expect(safeNum(42.5)).toBe(42.5);
      expect(safeNum(-10)).toBe(-10);
      expect(safeNum(0)).toBe(0);
    });

    it('returns number for valid string input', () => {
      expect(safeNum('42')).toBe(42);
      expect(safeNum('42.5')).toBe(42.5);
      expect(safeNum('-10')).toBe(-10);
      expect(safeNum('0')).toBe(0);
    });

    it('returns 0 for null', () => {
      expect(safeNum(null)).toBe(0);
    });

    it('returns 0 for undefined', () => {
      expect(safeNum(undefined)).toBe(0);
    });

    it('returns 0 for empty string', () => {
      expect(safeNum('')).toBe(0);
    });

    it('returns 0 for string "NaN"', () => {
      expect(safeNum('NaN')).toBe(0);
    });

    it('returns 0 for actual NaN', () => {
      expect(safeNum(NaN)).toBe(0);
    });

    it('returns 0 for non-numeric strings', () => {
      expect(safeNum('abc')).toBe(0);
      expect(safeNum('not a number')).toBe(0);
    });

    it('returns 0 for objects', () => {
      expect(safeNum({})).toBe(0);
      expect(safeNum([])).toBe(0);
    });

    it('handles negative zero correctly', () => {
      const result = safeNum('-0');
      // JavaScript distinguishes between -0 and +0, but both are effectively zero
      expect(Math.abs(result)).toBe(0);
    });

    it('handles scientific notation', () => {
      expect(safeNum('1e5')).toBe(100000);
      expect(safeNum('1.5e3')).toBe(1500);
    });

    it('handles strings with leading/trailing whitespace', () => {
      expect(safeNum('  42  ')).toBe(42);
      expect(safeNum('\n42\n')).toBe(42);
    });

    it('parses first number from string with mixed content', () => {
      expect(safeNum('42abc')).toBe(42);
      expect(safeNum('42.5 dollars')).toBe(42.5);
    });
  });
});
