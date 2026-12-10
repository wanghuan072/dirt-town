import { ArrowUpRight } from 'lucide-react';
import type { Article } from '@/types/content';
import styles from '@/style/page/tools/directory.module.css';

export default function ToolDirectory({ entries }: { entries: Article[] }) {
  const groups = [...new Set(entries.map(entry=>entry.group))];
  return <div className={styles.directory}>
    {groups.map(group=><section key={group}>
      <h2>{group}</h2>
      <ul>{entries.filter(entry=>entry.group===group).map(entry=><li key={entry.path}>
        <a href={entry.path}>
          <span className={styles.icon} aria-hidden="true">{entry.icon}</span>
          <div><h3>{entry.title}</h3><p>{entry.description}</p></div>
          <ArrowUpRight className={styles.arrow} size={18} aria-hidden="true"/>
        </a>
      </li>)}</ul>
    </section>)}
  </div>;
}
