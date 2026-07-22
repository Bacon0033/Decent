import { ArrowRight, ArrowUpRight, Facebook, Instagram, Youtube } from 'lucide-react';
import { publicAsset } from '../lib/publicAsset';

const footerGroups = [
  {
    title: 'Official channels',
    links: [
      { label: 'Support request', href: 'https://decentespresso.com/support/submit' },
      { label: 'Instagram', href: 'https://www.instagram.com/decentespressomachines/' },
      { label: 'WhatsApp', href: 'https://api.whatsapp.com/send/?phone=15557090787&text&type=phone_number&app_absent=0' },
      { label: 'WeChat', href: 'https://decentespresso.com/wechat' },
      { label: 'Messenger', href: 'https://www.messenger.com/login.php?next=https%3A%2F%2Fwww.messenger.com%2Ft%2F100063938828061%2F%3Fmessaging_source%3Dsource%253Apages%253Amessage_shortlink%26recurring_notification%3D0' },
      { label: 'YouTube playlists', href: 'https://www.youtube.com/channel/UCCXojfo44Qhwdg3zmOWIJ7A/playlists' },
    ],
  },
  {
    title: 'Decent community',
    links: [
      { label: 'Decent Forum', href: 'https://decentforum.com/' },
      { label: 'Discord', href: 'https://discord.com/channels/795391195852308501/797512880722804736' },
      { label: 'Telegram', href: 'https://t.me/decentespresso' },
      { label: 'Facebook group', href: 'https://www.facebook.com/groups/decentespresso/' },
    ],
  },
  {
    title: 'Community threads',
    links: [
      { label: 'Kaffee-Netz', href: 'https://www.kaffee-netz.de/threads/decent-espresso-maschinenbesprechung.109753/page-198' },
      { label: 'CoffeeSnobs Australia', href: 'https://coffeesnobs.com.au/forum/equipment/brewing-equipment-extreme-machines-3000/45175-decent-espresso-machines-de1-any-thoughts/page233' },
      { label: 'Home-Barista', href: 'https://www.home-barista.com/marketplace/decent-espresso-news-t66649-2890.html' },
      { label: 'Coffee Forums UK', href: 'https://www.coffeeforums.co.uk/threads/decent-espresso.28377/page-149' },
    ],
  },
];

const socialLinks = [
  {
    label: 'Facebook group',
    href: 'https://www.facebook.com/groups/decentespresso/',
    icon: Facebook,
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/decentespressomachines/',
    icon: Instagram,
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/channel/UCCXojfo44Qhwdg3zmOWIJ7A/',
    icon: Youtube,
  },
];

export function Footer() {
  return (
    <footer className="bg-primary text-white">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 sm:py-16">
        <div className="footer-top-grid grid gap-10 border-b border-white/10 pb-10 sm:gap-14 sm:pb-14">
          <div className="max-w-md">
            <img src={publicAsset('/images/decent/decent-wordmark.png')} alt="decent" width="373" height="135" loading="lazy" decoding="async" className="decent-wordmark-light h-auto w-[104px]" />
            <h3 className="mt-5 text-2xl leading-tight sm:text-3xl">Subscribe to Decent emails.</h3>
            <p className="mt-4 text-sm leading-6 text-white/62">
              Submit your email to receive product news, software updates, brewing ideas, and community highlights.
            </p>
            <form className="mt-7 flex max-w-md items-center rounded-full border border-white/15 bg-white/[0.06] p-1" onSubmit={(event) => event.preventDefault()}>
              <input
                type="email"
                placeholder="hello@yourname.com"
                aria-label="Email address"
                required
                className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-white/38 sm:px-4"
              />
              <button type="submit" className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-semibold text-primary transition-colors hover:bg-white/88 sm:gap-2 sm:px-4">
                Subscribe
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>

          <nav className="grid grid-cols-2 gap-x-5 gap-y-9 sm:gap-10 lg:grid-cols-3" aria-label="Footer links">
            {footerGroups.map((group) => (
              <div key={group.title}>
                <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/60">{group.title}</h4>
                <ul className="mt-5 space-y-3">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex max-w-full items-center gap-1.5 text-sm text-white/68 transition-colors hover:text-white"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-7 pt-8 md:flex-row md:items-center md:justify-between">
          <div>
            <img src={publicAsset('/images/decent/decent-wordmark.png')} alt="decent" width="373" height="135" loading="lazy" decoding="async" className="decent-wordmark-light h-auto w-[92px]" />
            <p className="mt-1 text-xs text-white/60">Placeholder slogan.</p>
          </div>

          <div className="flex items-center gap-2">
            {socialLinks.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                title={label}
                className="grid h-10 w-10 place-items-center rounded-full border border-white/12 text-white/65 transition-[color,background-color,border-color] hover:border-white/25 hover:bg-white/10 hover:text-white"
              >
                <Icon className="h-4.5 w-4.5" />
              </a>
            ))}
          </div>

          <p className="text-xs text-white/60">(c) 2026 Decent</p>
        </div>
      </div>
    </footer>
  );
}
