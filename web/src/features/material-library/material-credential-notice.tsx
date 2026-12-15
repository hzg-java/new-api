import { useTranslation } from 'react-i18next'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

export function MaterialCredentialNotice(props: { needsReentry: boolean }) {
  const { t } = useTranslation()
  return (
    <Alert variant={props.needsReentry ? 'destructive' : 'default'}>
      {props.needsReentry && (
        <AlertTitle>
          {t(
            'Legacy credentials cannot be used. Re-enter all credentials and save to resume testing.'
          )}
        </AlertTitle>
      )}
      <AlertDescription>
        {t('New credentials are stored unencrypted.')}
      </AlertDescription>
    </Alert>
  )
}
