export const USER_ROLES = {
  SYSTEM_ADMIN: 'Administrador del sistema',
  STORE_ADMIN: 'Administrador de tienda',
  CLIENT: 'Cliente',
};

export const STATUS_LABELS = {
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  BLOCKED: 'Bloqueado',
  PENDING: 'Pendiente',
  PAID: 'Pagado',
  ISSUED: 'Emitido',
  SUPERSEDED: 'Reemplazado',
};

export const STATUS_TONES = {
  ACTIVE: 'success',
  PAID: 'success',
  ISSUED: 'warning',
  PENDING: 'warning',
  SUPERSEDED: 'neutral',
  INACTIVE: 'danger',
  BLOCKED: 'danger',
};

export const CURRENCIES = [
  { value: 'PEN', label: 'Soles (PEN)' },
  { value: 'USD', label: 'Dólares (USD)' },
];

export const DOCUMENT_TYPES = [
  { value: 'DNI', label: 'DNI' },
  { value: 'CE', label: 'Carné de Extranjería' },
  { value: 'PASSPORT', label: 'Pasaporte' },
  { value: 'RUC', label: 'RUC' },
];

export const RATE_TYPES = [
  { value: 'EFFECTIVE', label: 'Efectiva' },
  { value: 'NOMINAL', label: 'Nominal' },
];

export const RATE_PERIODS = [
  { value: 'ANNUAL', label: 'Anual (360 días)' },
  { value: 'MONTHLY', label: 'Mensual (30 días)' },
];

export const CAPITALIZATION_PERIODS = [
  { value: 'MONTHLY', label: 'Mensual (30 días)' },
  { value: 'DAILY', label: 'Diaria (1 día)' },
];

export const PURCHASE_MODALITIES = [
  { value: 'INSTALLMENTS', label: 'En cuotas' },
  { value: 'END_OF_MONTH', label: 'Fin de mes (pago único)' },
];

export const MODALITY_LABELS = {
  INSTALLMENTS: 'Cuotas',
  END_OF_MONTH: 'Fin de mes',
};

export const AUDIT_ACTIONS = [
  { value: 'LOGIN', label: 'Inicio de sesión' },
  { value: 'LOGIN_FAILED', label: 'Intento fallido' },
  { value: 'PURCHASE_REGISTERED', label: 'Compra registrada' },
  { value: 'PAYMENT_REGISTERED', label: 'Pago registrado' },
];

export const AUDIT_ACTION_LABELS = Object.fromEntries(
  AUDIT_ACTIONS.map(({ value, label }) => [value, label]),
);
