import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDate,
  formatMoney,
  formatRateDescriptor,
  formatRatePercent,
  previewTeaFromRate,
  toIsoLocalDateTime,
} from '../src/lib/formatters.js';

test('previewTeaFromRate coincide con la convención 30/360 del motor financiero backend', () => {
  // 36 % nominal anual capitalizable mensualmente -> TEA 0.425760887
  const compTea = previewTeaFromRate({
    type: 'NOMINAL',
    percentValue: 36,
    period: 'ANNUAL',
    capitalization: 'MONTHLY',
  });
  assert.equal(compTea, 0.425760887);

  // 48 % nominal anual capitalizable mensualmente -> TEA 0.601032219
  const lateTea = previewTeaFromRate({
    type: 'NOMINAL',
    percentValue: 48,
    period: 'ANNUAL',
    capitalization: 'MONTHLY',
  });
  assert.equal(lateTea, 0.601032219);

  // 24 % efectiva anual -> TEA 0.24
  const effTea = previewTeaFromRate({
    type: 'EFFECTIVE',
    percentValue: 24,
    period: 'ANNUAL',
  });
  assert.equal(effTea, 0.24);
});

test('formateadores de dinero, porcentaje, fecha y descriptor de tasa', () => {
  assert.match(formatMoney(107.22, 'PEN'), /107\.22/);
  assert.match(formatMoney(300, 'USD'), /300\.00/);
  assert.equal(formatMoney(null, 'PEN'), '—');
  assert.equal(formatRatePercent(0.425760887, 4), '42.5761 %');
  assert.equal(formatDate('2026-10-26'), '26/10/2026');
  assert.equal(toIsoLocalDateTime('2026-09-15T10:30'), '2026-09-15T10:30:00');
  assert.equal(
    formatRateDescriptor({
      type: 'NOMINAL',
      value: 0.36,
      period: 'ANNUAL',
      capitalization: 'MONTHLY',
    }),
    '36.00 % Nominal anual, cap. mensual',
  );
});
