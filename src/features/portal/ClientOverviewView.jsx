import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { DetailGrid } from '../../components/DetailGrid.jsx';
import { Icon } from '../../components/Icon.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  formatDate,
  formatMoney,
  formatRateDescriptor,
  formatRatePercent,
} from '../../lib/formatters.js';

export function ClientOverviewView() {
  const [profile, setProfile] = useState(null);
  const [creditLine, setCreditLine] = useState(null);
  const [condition, setCondition] = useState(null);
  const [noCondition, setNoCondition] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    setNoCondition(false);
    try {
      const [profRes, lineRes, condRes] = await Promise.allSettled([
        portalApi.profile(),
        portalApi.creditLine(),
        portalApi.creditCondition(),
      ]);

      if (profRes.status === 'rejected') {
        throw profRes.reason;
      }
      setProfile(profRes.value);

      if (lineRes.status === 'fulfilled' && condRes.status === 'fulfilled') {
        setCreditLine(lineRes.value);
        setCondition(condRes.value);
      } else {
        setCreditLine(null);
        setCondition(null);
        setNoCondition(true);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const usedRatio =
    creditLine && Number(creditLine.creditLimit) > 0
      ? Math.min(100, (Number(creditLine.usedCredit) / Number(creditLine.creditLimit)) * 100)
      : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Resumen y línea de crédito</h1>
          <p>Consulta solo lectura de tu perfil, tienda vinculada y condiciones pactadas.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={load} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="alert alert-danger" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-sm" onClick={load}>
            Reintentar
          </button>
        </div>
      ) : loading ? (
        <div className="panel">
          <div className="empty-state" role="status">
            Cargando información de tu cuenta…
          </div>
        </div>
      ) : (
        <>
          {noCondition ? (
            <div className="alert alert-warning">
              Tu cuenta aún no tiene una condición de crédito vigente asignada por la tienda.
            </div>
          ) : (
            creditLine && (
              <div className="metrics-grid">
                <div className="metric-card">
                  <span className="metric-label">Límite autorizado</span>
                  <strong className="metric-value">
                    {formatMoney(creditLine.creditLimit, creditLine.currency)}
                  </strong>
                  <div className="credit-bar-track">
                    <div className="credit-bar-fill" style={{ width: `${usedRatio}%` }} />
                  </div>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Capital utilizado</span>
                  <strong className="metric-value">
                    {formatMoney(creditLine.usedCredit, creditLine.currency)}
                  </strong>
                  <span className="metric-note">Capital de cuotas pendientes</span>
                </div>
                <div className="metric-card">
                  <span className="metric-label">Cupo disponible</span>
                  <strong className="metric-value accent">
                    {formatMoney(creditLine.availableCredit, creditLine.currency)}
                  </strong>
                  <span className="metric-note">Se libera al pagar tus estados de cuenta</span>
                </div>
              </div>
            )
          )}

          {condition && (
            <div className="panel" style={{ marginBottom: 16 }}>
              <div className="panel-header">
                <h2>Condición de crédito vigente</h2>
                <StatusBadge status="ACTIVE" label="Vigente" />
              </div>
              <div className="panel-body">
                <DetailGrid
                  items={[
                    { label: 'Moneda', value: condition.currency },
                    {
                      label: 'Tasa compensatoria pactada',
                      value: formatRateDescriptor(condition.compensatoryRate),
                      tabular: true,
                    },
                    {
                      label: 'TEA compensatoria',
                      value: formatRatePercent(
                        condition.compensatoryRate?.effectiveAnnualRate,
                        6,
                      ),
                      tabular: true,
                    },
                    {
                      label: 'Tasa moratoria pactada',
                      value: formatRateDescriptor(condition.lateRate),
                      tabular: true,
                    },
                    {
                      label: 'TEA moratoria',
                      value: formatRatePercent(condition.lateRate?.effectiveAnnualRate, 6),
                      tabular: true,
                    },
                    {
                      label: 'Máximo de cuotas',
                      value: `${condition.maxInstallmentMonths} meses`,
                      tabular: true,
                    },
                    {
                      label: 'Corte mensual',
                      value: `Día ${condition.cutoffDay} a las ${condition.cutoffTime}`,
                      tabular: true,
                    },
                    {
                      label: 'Día de pago',
                      value: `Día ${condition.paymentDay} de cada mes`,
                      tabular: true,
                    },
                    {
                      label: 'Vigente desde',
                      value: formatDate(condition.validFrom),
                      tabular: true,
                    },
                  ]}
                />
              </div>
            </div>
          )}

          {profile && (
            <div className="panel">
              <div className="panel-header">
                <h2>Mis datos y tienda</h2>
                <StatusBadge status={profile.status} />
              </div>
              <div className="panel-body">
                <DetailGrid
                  items={[
                    {
                      label: 'Nombre completo',
                      value: [profile.name, profile.lastName].filter(Boolean).join(' '),
                    },
                    {
                      label: 'Documento',
                      value: `${profile.documentType} ${profile.documentNumber}`,
                      tabular: true,
                    },
                    { label: 'Teléfono', value: profile.phone || '—', tabular: true },
                    { label: 'Correo', value: profile.email || '—' },
                    { label: 'Dirección', value: profile.address || '—' },
                    { label: 'Tienda afiliada', value: profile.store?.name || '—' },
                    {
                      label: 'Teléfono de tienda',
                      value: profile.store?.phone || '—',
                      tabular: true,
                    },
                    { label: 'Dirección de tienda', value: profile.store?.address || '—' },
                  ]}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
