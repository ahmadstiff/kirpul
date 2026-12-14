import { EmptyState, LinkButton } from '../components/ui'
import { defineDict, useT } from '../lib/i18n'

const dict = defineDict({
  en: { title: 'Page not found', body: 'The link may be wrong or incomplete.', home: 'Back to home' },
  id: { title: 'Halaman tidak ditemukan', body: 'Link mungkin salah atau tidak lengkap.', home: 'Kembali ke beranda' },
})

export default function NotFound() {
  const t = useT(dict)
  return (
    <div className="px-5 pt-16">
      <EmptyState
        icon="info"
        title={t('title')}
        body={t('body')}
        action={
          <LinkButton to="/" block={false} size="md">
            {t('home')}
          </LinkButton>
        }
      />
    </div>
  )
}
