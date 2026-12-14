import { Icon, IconButton } from '@/components';
import { people } from './dashboard-data';
import { labels, scopeName } from './dashboard-ui';
import { useDashboard, dashboardClick, switchRole } from './dashboard';

export function useIdentity() {
  const { role, lang, theme } = useDashboard();
  const name = people[role];
  return {
    name,
    lang,
    theme,
    initials: name
      .split(' ')
      .map((word) => word[0])
      .join(''),
    email: role + '.demo',
    roles: [labels()[role], scopeName(role === 'admin' ? 'all' : 'JUS')],
  };
}

export function DashboardTools() {
  const { role, db } = useDashboard();
  const x = labels();
  const unread = db?.notifications.filter((n) => n.role === role && !n.read).length || 0;
  return (
    <div id="adminRoleSlot" onClick={dashboardClick} className="flex min-w-0 items-center gap-1">
      <label className="relative flex min-w-0 items-center">
        <select
          data-lc-role=""
          aria-label={x.role}
          title={role + '.demo'}
          value={role}
          onChange={(e) => switchRole(e.target.value)}
          className="h-8 w-full min-w-0 appearance-none rounded-10 bg-field-on-panel pl-2 pr-6 text-13"
        >
          {Object.keys(people).map((key) => (
            <option key={key} value={key}>
              {x[key]}
            </option>
          ))}
        </select>
        <Icon name="chev-d" size={14} className="pointer-events-none absolute right-1.5" />
      </label>
      <IconButton label={x.help} id="dashboardHelp" data-op="help" disabled={!db}>
        <Icon name="info" size={17} />
      </IconButton>
      <IconButton
        label={x.notice + ' · ' + unread}
        id="dashboardBell"
        data-op="notice"
        disabled={!db}
        className="relative"
      >
        <Icon name="bell" size={17} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-red-fill px-1 text-10 font-medium text-white">
            {unread}
          </span>
        )}
      </IconButton>
    </div>
  );
}
