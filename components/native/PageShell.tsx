// 站点内页共用的外壳：跳过链接在页眉里，页眉页脚是全站同一套。
// 页面自己的骨架由各自的页面组件决定，这里只管上下两条边。

import type { ReactNode } from "react";

import { SiteFooter, SiteHeader, type ChromeConfig } from "../site/SiteChrome";

export function PageShell({
  config,
  activePath,
  children,
}: {
  config: ChromeConfig;
  activePath?: string;
  children: ReactNode;
}) {
  return (
    <>
      <SiteHeader config={config} activePath={activePath ?? ""} />
      {children}
      <SiteFooter config={config} />
    </>
  );
}
