import { MODALITY_LABELS } from '../lib/enums.js';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  formatRatePercent,
} from '../lib/formatters.js';
import { DataTable } from './DataTable.jsx';
import { DetailGrid } from './DetailGrid.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function PurchaseDetailContent({ purchase }) {
  if (!purchase) return null;
  const currency = purchase.currency;

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Importe de productos</span>
          <strong className="metric-value">{formatMoney(purchase.itemsTotal, currency)}</strong>
          <span className="metric-note">A precio de crédito</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Capital financiado</span>
          <strong className="metric-value">{formatMoney(purchase.financedAmount, currency)}</strong>
          <span className="metric-note tabular">
            {purchase.graceDays} días de gracia capitalizados
          </span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Total a pagar</span>
          <strong className="metric-value accent">
            {formatMoney(purchase.totalToPay, currency)}
          </strong>
          <span className="metric-note tabular">
            Interés total: {formatMoney(purchase.totalInterest, currency)}
          </span>
        </div>
      </div>

      <DetailGrid
        items={[
          { label: 'Compra', value: `#${purchase.id}`, tabular: true },
          { label: 'Cliente', value: `#${purchase.clientId}`, tabular: true },
          { label: 'Condición', value: `#${purchase.creditConditionId}`, tabular: true },
          { label: 'Fecha de compra', value: formatDateTime(purchase.purchasedAt), tabular: true },
          {
            label: 'Modalidad',
            value: `${MODALITY_LABELS[purchase.modality] || purchase.modality} (${purchase.installmentCount} ${purchase.installmentCount === 1 ? 'cuota' : 'cuotas'})`,
          },
          { label: 'TEA compensatoria', value: formatRatePercent(purchase.tea, 6), tabular: true },
          { label: 'TEA moratoria', value: formatRatePercent(purchase.lateTea, 6), tabular: true },
          { label: 'Corte del ciclo', value: formatDate(purchase.cycleCutoffDate), tabular: true },
          { label: 'Pago del ciclo', value: formatDate(purchase.cyclePaymentDate), tabular: true },
        ]}
      />

      <h3 style={{ margin: '20px 0 8px', fontSize: 13, color: 'var(--text-strong)' }}>
        Productos incluidos
      </h3>
      <div className="panel">
        <DataTable
          rows={purchase.items || []}
          emptyMessage="Sin productos."
          columns={[
            { key: 'productName', label: 'Producto' },
            { key: 'unitOfMeasure', label: 'Unidad' },
            {
              key: 'quantity',
              label: 'Cantidad',
              align: 'right',
              tabular: true,
              render: (r) => formatNumber(r.quantity, 3),
            },
            {
              key: 'unitPrice',
              label: 'Precio crédito',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.unitPrice, currency),
            },
            {
              key: 'subtotal',
              label: 'Subtotal',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.subtotal, currency),
            },
          ]}
        />
      </div>

      <h3 style={{ margin: '20px 0 8px', fontSize: 13, color: 'var(--text-strong)' }}>
        Cronograma de cuotas
      </h3>
      <div className="panel">
        <DataTable
          rows={purchase.installments || []}
          emptyMessage="Sin cuotas."
          columns={[
            {
              key: 'installmentNumber',
              label: 'Cuota',
              tabular: true,
              render: (r) => `#${r.installmentNumber}`,
            },
            {
              key: 'dueDate',
              label: 'Vencimiento',
              tabular: true,
              render: (r) => formatDate(r.dueDate),
            },
            {
              key: 'principalPart',
              label: 'Capital',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.principalPart, currency),
            },
            {
              key: 'interestPart',
              label: 'Interés',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.interestPart, currency),
            },
            {
              key: 'amount',
              label: 'Cuota total',
              align: 'right',
              tabular: true,
              render: (r) => <strong>{formatMoney(r.amount, currency)}</strong>,
            },
            { key: 'status', label: 'Estado', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'paidAt',
              label: 'Fecha de pago',
              tabular: true,
              render: (r) => formatDateTime(r.paidAt),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function StatementDetailContent({ statement, onPayClick }) {
  if (!statement) return null;
  const currency = statement.currency;

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">Cuotas del ciclo</span>
          <strong className="metric-value">
            {formatMoney(statement.currentAmount, currency)}
          </strong>
        </div>
        <div className="metric-card">
          <span className="metric-label">Arrastrado vencido</span>
          <strong className="metric-value">
            {formatMoney(statement.overdueAmount, currency)}
          </strong>
        </div>
        <div className="metric-card">
          <span className="metric-label">Mora proyectada</span>
          <strong className="metric-value">
            {formatMoney(statement.lateInterest, currency)}
          </strong>
          <span className="metric-note">Al {formatDate(statement.paymentDate)}</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Total del estado</span>
          <strong className="metric-value accent">
            {formatMoney(statement.totalToPay, currency)}
          </strong>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 14,
          flexWrap: 'wrap',
          marginBottom: 16,
        }}
      >
        <div style={{ flex: 1 }}>
          <DetailGrid
            items={[
              { label: 'Estado de cuenta', value: `#${statement.id}`, tabular: true },
              { label: 'Cliente', value: `#${statement.clientId}`, tabular: true },
              { label: 'Fecha de corte', value: formatDate(statement.cycleCutoffDate), tabular: true },
              { label: 'Fecha de pago', value: formatDate(statement.paymentDate), tabular: true },
              { label: 'Emitido el', value: formatDateTime(statement.issuedAt), tabular: true },
              { label: 'Estado', value: <StatusBadge status={statement.status} /> },
            ]}
          />
        </div>
        {onPayClick && statement.status === 'ISSUED' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onPayClick(statement)}
          >
            Registrar pago
          </button>
        )}
      </div>

      <h3 style={{ margin: '14px 0 8px', fontSize: 13, color: 'var(--text-strong)' }}>
        Cuotas incluidas en el estado
      </h3>
      <div className="panel">
        <DataTable
          rows={statement.lines || []}
          emptyMessage="Sin cuotas en este estado."
          columns={[
            {
              key: 'purchaseId',
              label: 'Compra',
              tabular: true,
              render: (r) => `#${r.purchaseId}`,
            },
            {
              key: 'installmentNumber',
              label: 'Cuota',
              tabular: true,
              render: (r) => `${r.installmentNumber}/${r.installmentCount}`,
            },
            {
              key: 'dueDate',
              label: 'Vencimiento',
              tabular: true,
              render: (r) => formatDate(r.dueDate),
            },
            {
              key: 'principalPart',
              label: 'Capital',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.principalPart, currency),
            },
            {
              key: 'interestPart',
              label: 'Interés',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.interestPart, currency),
            },
            {
              key: 'amount',
              label: 'Monto cuota',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.amount, currency),
            },
            {
              key: 'overdue',
              label: 'Situación',
              render: (r) =>
                r.overdue ? (
                  <span className="badge badge-danger tabular">Vencida ({r.lateDays} d)</span>
                ) : (
                  <span className="badge badge-neutral">Del ciclo</span>
                ),
            },
            {
              key: 'lateInterest',
              label: 'Mora proy.',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.lateInterest, currency),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function PaymentDetailContent({ payment }) {
  if (!payment) return null;
  const currency = payment.currency;

  return (
    <div>
      <div className="metrics-grid">
        <div className="metric-card">
          <span className="metric-label">1.º Mora pagada</span>
          <strong className="metric-value">
            {formatMoney(payment.lateInterestPaid, currency)}
          </strong>
        </div>
        <div className="metric-card">
          <span className="metric-label">2.º Interés compensatorio</span>
          <strong className="metric-value">{formatMoney(payment.interestPaid, currency)}</strong>
        </div>
        <div className="metric-card">
          <span className="metric-label">3.º Capital amortizado</span>
          <strong className="metric-value">{formatMoney(payment.principalPaid, currency)}</strong>
          <span className="metric-note">Libera cupo de crédito</span>
        </div>
        <div className="metric-card">
          <span className="metric-label">Total pagado</span>
          <strong className="metric-value accent">{formatMoney(payment.totalPaid, currency)}</strong>
        </div>
      </div>

      <DetailGrid
        items={[
          { label: 'Pago', value: `#${payment.id}`, tabular: true },
          { label: 'Estado de cuenta', value: `#${payment.statementId}`, tabular: true },
          { label: 'Cliente', value: `#${payment.clientId}`, tabular: true },
          { label: 'Fecha de pago', value: formatDateTime(payment.paidAt), tabular: true },
          { label: 'Moneda', value: payment.currency },
        ]}
      />

      <h3 style={{ margin: '20px 0 8px', fontSize: 13, color: 'var(--text-strong)' }}>
        Imputación por cuota (mora → interés → capital)
      </h3>
      <div className="panel">
        <DataTable
          rows={payment.lines || []}
          emptyMessage="Sin detalle de cuotas."
          columns={[
            {
              key: 'purchaseId',
              label: 'Compra',
              tabular: true,
              render: (r) => `#${r.purchaseId}`,
            },
            {
              key: 'installmentNumber',
              label: 'Cuota',
              tabular: true,
              render: (r) => `#${r.installmentNumber}`,
            },
            {
              key: 'dueDate',
              label: 'Vencimiento',
              tabular: true,
              render: (r) => formatDate(r.dueDate),
            },
            {
              key: 'lateDays',
              label: 'Atraso real',
              align: 'right',
              tabular: true,
              render: (r) => `${r.lateDays} d`,
            },
            {
              key: 'lateInterestPaid',
              label: 'Mora',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.lateInterestPaid, currency),
            },
            {
              key: 'interestPaid',
              label: 'Interés',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.interestPaid, currency),
            },
            {
              key: 'principalPaid',
              label: 'Capital',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.principalPaid, currency),
            },
            {
              key: 'total',
              label: 'Total',
              align: 'right',
              tabular: true,
              render: (r) => <strong>{formatMoney(r.total, currency)}</strong>,
            },
          ]}
        />
      </div>
    </div>
  );
}
