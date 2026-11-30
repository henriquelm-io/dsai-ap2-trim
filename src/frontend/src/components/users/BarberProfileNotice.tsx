import { Link } from 'react-router-dom';
import styles from '../account/Account.module.css';

// A conta com perfil Barbeiro ainda não tem o perfil de barbeiro (comissão, serviços e escala):
// ele é criado na aba Barbeiros (SPEC/2026-11-30-admin-usuarios-gestao.md).

const BarberProfileNotice = () => (
  <p className={styles.hint} role="note">
    O perfil de barbeiro (comissão, serviços e escala) é criado depois, na aba{' '}
    <Link to="/admin/barbeiros">Barbeiros</Link>.
  </p>
);

export default BarberProfileNotice;
