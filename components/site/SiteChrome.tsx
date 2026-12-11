// 需求雷达 · 站点页眉与页脚（整站共用）。
//
// 页眉：品牌 → 两个页面链接靠在一起 → 右侧账户区；手机上收进一枚「菜单」抽屉。
// 页脚：config.footerGroups 的三栏、脚注与备案式小字。

"use client";

import { usePathname } from "next/navigation";

import { uiStringsFor } from "@/lib/ui-strings";

export type ChromeLink = { label: string; href: string };
export type ChromeGroup = { title: string; links: ChromeLink[] };
export type ChromeConfig = {
  brandName?: string;
  brandLogo?: string | null;
  nav?: ChromeLink[];
  footerGroups?: ChromeGroup[];
  footerNote?: string | null;
  language?: string;
  siteUrl?: string;
};

function currentPath(href: string): string {
  return href.endsWith("/") ? href : `${href}/`;
}

export function SiteHeader({ config, activePath = "" }: { config: ChromeConfig; activePath?: string }) {
  const t = uiStringsFor(config.language ?? "zh-CN");
  const pathname = usePathname();
  const here = activePath || pathname || "";
  const isActive = (href: string) => (here ? currentPath(here) === currentPath(href) : false);
  const nav = config.nav ?? [];
  const groups = config.footerGroups ?? [];
  const pageLinks = groups.flatMap((group) => group.links).filter((link) => !nav.some((item) => currentPath(item.href) === currentPath(link.href)));
  // 免费先上线：还没有登录可接，页面上就不放登录入口（连一个灰着的「即将开放」
  // 也不放，那是把没做的事摆给访客看）。等钥匙接上，这里接回账户区。
  return (
    <>
      <a className="skip-link" href="#main">
        {t.skipToContent}
      </a>
      <header className="chrome-header">
      <div className="chrome-bar">
        <a className="chrome-brand" href="/">
          {config.brandLogo ? <img src={config.brandLogo} alt="" width={28} height={28} className="chrome-mark" /> : null}
          <span className="chrome-brand-name">{config.brandName ?? "需求雷达"}</span>
        </a>

        <nav className="chrome-nav" aria-label={t.navLabel}>
          {nav.map((item) => (
            <a
              key={item.href}
              className="chrome-link"
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="chrome-right">
          <details className="chrome-menu">
            <summary aria-label={t.menuLabel}>
              <span aria-hidden="true" className="chrome-menu-bars" />
              <span>{t.menuLabel}</span>
            </summary>
            <div className="chrome-menu-panel">
              {nav.map((item) => (
                <a
                  key={item.href}
                  className="chrome-link"
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.label}
                </a>
              ))}
              {pageLinks.map((link) => (
                <a
                  key={link.href}
                  className="chrome-link"
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                >
                  {link.label}
                </a>
              ))}
            </div>
          </details>
        </div>
      </div>
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: ChromeConfig }) {
  const t = uiStringsFor(config.language ?? "zh-CN");
  const groups = config.footerGroups ?? [];
  const year = 2026;

  return (
    <footer className="chrome-footer">
      <div className="chrome-footer-inner">
        <div className="chrome-footer-groups">
          {groups.map((group) => (
            <div className="chrome-footer-group" key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="chrome-footer-small">
          <span>{`© ${year} ${config.brandName ?? "需求雷达"}`}</span>
          <span>{t.footerLabel}</span>
          <a href="https://shipsite.ai" rel="noopener noreferrer">
            {t.footerBuiltWith}
          </a>
        </div>
        {config.footerNote ? <p className="chrome-footer-note">{config.footerNote}</p> : null}
      </div>
    </footer>
  );
}
