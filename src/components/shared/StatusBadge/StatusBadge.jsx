import { Badge } from '../../ui/Badge/Badge.jsx';
import { statusTone } from '../../../utils/statusMappings.js';

export function StatusBadge({ status, label = status }) {
  return <Badge tone={statusTone(status)}>{label}</Badge>;
}
