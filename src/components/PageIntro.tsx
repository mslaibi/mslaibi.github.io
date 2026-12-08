import type { ReactNode } from 'react'
import styles from './PageIntro.module.css'

type Props = { title: string; children?: ReactNode; aside?: ReactNode }

export function PageIntro({ title, children, aside }: Props) {
  return (
    <header className={`wrap ${styles.intro}`}>
      <h1 className={styles.title}>
        <span className={styles.titleInner}>{title}</span>
      </h1>
      {children && <div className={styles.body}>{children}</div>}
      {aside && <div className={styles.aside}>{aside}</div>}
    </header>
  )
}
