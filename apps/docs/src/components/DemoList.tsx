import Link from '@docusaurus/Link';
import { useDocById, useDocsSidebar } from '@docusaurus/plugin-content-docs/client';
import type { PropSidebarItemLink } from '@docusaurus/plugin-content-docs';

function Card({ item }: { item: PropSidebarItemLink }) {
  const about = useDocById(item.docId);
  return (
    <li>
      <Link to={item.href}>{item.label}</Link>
      <p>{about?.description}</p>
    </li>
  );
}

/** Every demo of the sidebar, in its groups. */
export function DemoList() {
  // The sidebar is one category, "Demos", with the groups inside.
  const [all] = useDocsSidebar()?.items ?? [];
  const groups = all?.type === 'category' ? all.items : [];
  return groups.map((group) =>
    group.type === 'category' ? (
      <section key={group.label}>
        <h2>{group.label}</h2>
        <ul className="demo-list">
          {group.items.map((item) =>
            item.type === 'link' ? <Card key={item.href} item={item} /> : null,
          )}
        </ul>
      </section>
    ) : null,
  );
}
