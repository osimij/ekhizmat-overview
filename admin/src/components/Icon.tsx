import * as H from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import type { SVGProps } from 'react';

/**
 * Icon names mirror the live app (web-dev/packages/ui-kit Icon.tsx) so a name
 * read from the existing source (`i-star8`, `chev-r`, …) renders the same glyph.
 * For anything not in the map, pass a Hugeicons object via `icon`.
 */
const icons = {
  search: H.Search01Icon, fire: H.FireIcon, bell: H.Notification02Icon, globe: H.Globe02Icon,
  moon: H.Moon02Icon, sun: H.Sun01Icon, biz: H.Store01Icon, baby: H.Baby01Icon, rings: H.WeddingIcon,
  move: H.TruckDeliveryIcon, job: H.JobSearchIcon, retire: H.SunsetIcon, shield: H.Shield01Icon,
  wallet: H.Wallet01Icon, doc: H.File02Icon, qr: H.QrCodeIcon, check: H.Tick02Icon,
  'chev-d': H.ArrowDown01Icon, 'chev-r': H.ArrowRight01Icon, 'chev-l': H.ArrowLeft01Icon,
  'chev-u': H.ArrowUp01Icon, clock: H.Clock01Icon, chat: H.BubbleChatIcon, star8: H.StarIcon,
  'cat-health': H.HealthIcon, 'cat-cert': H.DocumentValidationIcon, 'cat-transport': H.Car01Icon,
  'cat-family': H.UserGroupIcon, 'cat-edu': H.Mortarboard01Icon, 'cat-passport': H.Passport01Icon,
  'cat-tax': H.TaxesIcon, 'cat-land': H.Home01Icon, 'cat-other': H.GridViewIcon, 'cat-gov': H.BankIcon,
  'cat-justice': H.JusticeScale01Icon, 'cat-culture': H.MaskTheater01Icon, 'cat-license': H.LicenseIcon,
  'cat-accred': H.NoteDoneIcon, lock: H.SquareLock01Icon, eye: H.ViewIcon, out: H.Logout01Icon,
  call: H.CallIcon, mail: H.Mail01Icon, pin: H.Location01Icon, plus: H.Add01Icon,
  'user-add': H.UserRoundPlusIcon, users: H.UserMultipleIcon, filter: H.FilterIcon, sort: H.ArrowUpDownIcon,
  gear: H.Settings02Icon, edit: H.PencilEdit01Icon, trash: H.Delete02Icon, download: H.Download04Icon,
  upload: H.Upload04Icon, calendar: H.Calendar03Icon, dash: H.DashboardSquare02Icon, inbox: H.InboxIcon,
  dots: H.MoreHorizontalIcon, role: H.UserShield01Icon, building: H.Building06Icon, history: H.Time04Icon,
  money: H.Money01Icon, 'arrow-ur': H.ArrowUpRight01Icon, info: H.InformationCircleIcon,
  paperclip: H.Attachment01Icon, card: H.CreditCardIcon, sign: H.SignatureIcon, x: H.Cancel01Icon,
  refresh: H.RefreshIcon, 'panel-left': H.PanelLeftIcon, user: H.UserIcon, 'users-2': H.UserMultipleIcon,
  face: H.FaceIdIcon, 'shield-check': H.ShieldCheckIcon,
} satisfies Record<string, IconSvgElement>;

export type IconName = keyof typeof icons;

type IconProps = Omit<SVGProps<SVGSVGElement>, 'strokeWidth' | 'ref'> & {
  size?: number;
  strokeWidth?: number;
} & ({ name: IconName | `i-${IconName}`; icon?: never } | { icon: IconSvgElement; name?: never });

export function Icon({ name, icon, size = 18, strokeWidth = 1.5, ...props }: IconProps) {
  const glyph = icon ?? icons[name!.replace(/^i-/, '') as IconName];
  return (
    <HugeiconsIcon
      icon={glyph}
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      focusable="false"
      className={props.className}
      style={props.style}
    />
  );
}
