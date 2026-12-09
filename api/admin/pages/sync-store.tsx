import { useState } from 'react';
import { PageContainer } from '@keystone-6/core/admin-ui/components';
import { Button } from '@keystar/ui/button';
import { Heading } from '@keystar/ui/typography';
import { toastQueue } from '@keystar/ui/toast';

export default function SyncStore() {
  const [isLoading, setLoading] = useState(false);

  async function sync() {
    setLoading(true);
    const response = await fetch('/rest/sync-store', { method: 'POST' });
    const respBody = await response.json();
    if (respBody.complete) {
      toastQueue.positive('Success! Products synced from Printful.');
    } else {
      toastQueue.critical(respBody.message ?? 'Could not sync products.');
    }
    setLoading(false);
  }

  return (
    <PageContainer header={<Heading size="small">Sync Store</Heading>}>
      <h4>Sync with Printful</h4>
      <p>
        In order to sync latest changes from Printful to our store, you'll need to click the button
        below. This is a non-destructive operation.
      </p>
      <Button alignSelf="start" prominence="high" tone="accent" isPending={isLoading} onPress={sync}>
        Sync now
      </Button>
    </PageContainer>
  );
}
