import { STATUS_BADGE_MAP } from '../utils/constants';

const StatusBadge = ({ status }) => {
  const style =
    STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.Inconclusive;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {status}
    </span>
  );
};

export default StatusBadge;
