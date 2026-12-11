// 需求雷达 · 联系我们
//
// 写信这件事放在首屏：左边就是表单，右边说清楚写什么我们能答、什么不归我们。
// 表单落在站点自己的 Worker 上（D1），状态行会告诉访客信有没有存下。

import type { PageContent } from "../../lib/content";
import { uiStringsFor } from "../../lib/ui-strings";
import type { ChromeConfig } from "../site/SiteChrome";
import { ContactForm } from "./ContactForm";
import { RichText } from "./RichText";
import { PageShell } from "./PageShell";
import { CopySections, type CopySection } from "./DocParts";

type Props = {
  route: { path: string };
  content: PageContent;
  config: ChromeConfig;
};

type ContactContent = {
  h1: string;
  heroText: string;
  sections: CopySection[];
};

export default function ContactPage({ route, content, config }: Props) {
  const c = content as unknown as ContactContent;
  const t = uiStringsFor(config.language ?? "zh");

  return (
    <PageShell config={config} activePath={route.path}>
      <main id="main" className="page-main doc-page">
        <header className="doc-head">
          <h1>{c.h1}</h1>
          <p>
            <RichText text={c.heroText} />
          </p>
        </header>

        <div className="doc-body">
          <div className="contact-layout">
            <ContactForm
              labels={{
                title: t.contactFormTitle,
                name: t.contactName,
                namePlaceholder: t.contactNamePlaceholder,
                email: t.contactEmail,
                emailPlaceholder: t.contactEmailPlaceholder,
                message: t.contactMessage,
                messagePlaceholder: t.contactMessagePlaceholder,
                submit: t.contactSubmit,
                sending: t.contactSending,
                sent: t.contactSent,
                failed: t.contactFailed,
                required: t.contactRequired,
              }}
            />
            <aside className="contact-aside" aria-label={t.contactAsideTitle}>
              <h2>{t.contactAsideTitle}</h2>
              <CopySections sections={c.sections ?? []} checkedLabel={t.docTableChecked} />
            </aside>
          </div>

          <div className="page-end">
            <h2>{t.endTitle}</h2>
            <p>{t.endBody}</p>
            <a className="button-primary" href="/#tool">
              {t.endAction}
            </a>
          </div>
        </div>
      </main>
    </PageShell>
  );
}
