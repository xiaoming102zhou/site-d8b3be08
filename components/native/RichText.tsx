// 把已批准文案里的行内链接（[文字](https://…)）渲染成真的外链，
// 其余文字原样显示；不解析任何别的 Markdown。

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

export function RichText({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  LINK.lastIndex = 0;
  while ((match = LINK.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const href = match[2];
    const external = /^https?:\/\//i.test(href);
    nodes.push(
      <a key={`${match.index}-${href}`} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {match[1]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}
