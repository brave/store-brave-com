import { useState } from 'react';
import { PageContainer } from '@keystone-6/core/admin-ui/components';
import { Box, VStack } from '@keystar/ui/layout';
import { Button } from '@keystar/ui/button';
import { TextField } from '@keystar/ui/text-field';
import { Heading } from '@keystar/ui/typography';
import { toastQueue } from '@keystar/ui/toast';
import { decrypt } from '../../utils/decrypt';

export default function DecryptRecipient() {
  const [isLoading, setLoading] = useState(false);
  const [keyId, setKeyId] = useState('');
  const [encryptedString, setEncryptedString] = useState('');
  const [decryptedString, setDecryptedString] = useState(null as object | null);

  async function decryptString() {
    if (keyId && encryptedString) {
      setLoading(true);
      const response = await fetch('/rest/keys/' + keyId);
      const respBody = await response.json();

      if (response.status === 200 && respBody.key) {
        try {
          const decrypted = decrypt(encryptedString, respBody.key);
          setDecryptedString(decrypted);
        } catch (e) {
          toastQueue.critical('Could not decrypt string.');
        }
      } else {
        toastQueue.critical(respBody.message ?? 'Could not fetch key.');
      }
      setLoading(false);
    }
  }

  return (
    <PageContainer header={<Heading size="small">Decrypt recipient</Heading>}>
      <h4>Decrypt recipient info</h4>
      <p>
        To inspect recipient info provided to stripe, please paste the keyId and encrypted recipient
        string in the boxes below.
      </p>
      <VStack gap="large" width="100%">
        <TextField label="Key ID" value={keyId} onChange={setKeyId} />
        <TextField
          label="Encrypted recipient string"
          value={encryptedString}
          onChange={setEncryptedString}
        />
        <Button
          alignSelf="start"
          prominence="high"
          tone="accent"
          isPending={isLoading}
          isDisabled={!keyId || !encryptedString}
          onPress={decryptString}
        >
          Decrypt
        </Button>
        {decryptedString && (
          <Box backgroundColor="surfaceSecondary" padding="medium" borderRadius="medium">
            <pre>
              <code>{JSON.stringify(decryptedString, null, 2)}</code>
            </pre>
          </Box>
        )}
      </VStack>
    </PageContainer>
  );
}
