const ACCOUNT_IDS_KEY = 'socialdesk.superadmin.deletedAccountIds';
const ADMIN_IDS_KEY = 'socialdesk.superadmin.deletedAdminIds';

function readIds(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function getDeletedAccountIds() {
  return readIds(ACCOUNT_IDS_KEY);
}

export function getDeletedAdminIds() {
  return readIds(ADMIN_IDS_KEY);
}

export function rememberDeletedAccount(id, role) {
  if (id == null) return;
  const accountIds = new Set(getDeletedAccountIds());
  accountIds.add(String(id));
  localStorage.setItem(ACCOUNT_IDS_KEY, JSON.stringify([...accountIds]));

  if (String(role || '').toLowerCase().replace(/[\s_-]/g, '') === 'admin') {
    const adminIds = new Set(getDeletedAdminIds());
    adminIds.add(String(id));
    localStorage.setItem(ADMIN_IDS_KEY, JSON.stringify([...adminIds]));
  }
}
