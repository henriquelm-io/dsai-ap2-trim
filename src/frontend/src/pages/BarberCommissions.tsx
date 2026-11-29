import { useState } from 'react';
import CommissionsView from '../components/commissions/CommissionsView';
import { useMyCommissions } from '../hooks/useCommissions';
import { NO_PERIOD, type Period } from '../utils/period';
import styles from './AdminShared.module.css';

// "Minhas comissões" no painel do barbeiro (SPEC/2026-11-28-painel-comissoes.md): as comissões
// dele no período, com os totais pendente e pago. Só leitura: quem paga é o admin.

const BarberCommissions = () => {
  const [period, setPeriod] = useState<Period>(NO_PERIOD);
  const { data, status, loadError, reload } = useMyCommissions();

  return (
    <div className={styles.adminContainer}>
      <div className={styles.header}>
        <h2 className={styles.title}>💰 Minhas comissões</h2>
      </div>
      <CommissionsView
        commissions={data}
        status={status}
        loadError={loadError}
        reload={reload}
        period={period}
        onPeriod={setPeriod}
      />
    </div>
  );
};

export default BarberCommissions;
