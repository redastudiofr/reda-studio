import {Link} from 'react-router';
import {useT} from '~/lib/i18n';

/** "Home / Collections / Current page" above collection and product pages. */
export function Breadcrumbs({current}: {current: string}) {
  const t = useT();
  return (
    <nav className="crumbs" aria-label={t('crumbs.label')}>
      <ol>
        <li>
          <Link to="/" prefetch="intent">
            {t('crumbs.home')}
          </Link>
        </li>
        <li>
          <Link to="/collections" prefetch="intent">
            {t('crumbs.collections')}
          </Link>
        </li>
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
