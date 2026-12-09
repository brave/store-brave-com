import { useEffect } from 'react';
import {
  getHrefFromList,
  NavContainer,
  NavFooter,
  NavItem,
  NavList,
  DeveloperResourcesMenu
} from '@keystone-6/core/admin-ui/components';
import type { NavigationProps } from '@keystone-6/core/admin-ui/components';
import { gql, useMutation, useQuery } from '@keystone-6/core/admin-ui/apollo';
import type { TypedDocumentNode } from '@keystone-6/core/admin-ui/apollo';
import { ActionButton } from '@keystar/ui/button';
import { Divider } from '@keystar/ui/layout';
import { Tooltip, TooltipTrigger } from '@keystar/ui/tooltip';
import { Text } from '@keystar/ui/typography';
import { useNavigate } from '@keystar/ui/router';

const AUTHENTICATED_ITEM: TypedDocumentNode<{
  authenticatedItem: { label: string } | null;
}> = gql`
  query KsFetchAuthenticatedItem {
    authenticatedItem {
      label: name
    }
  }
`;

export function CustomNavigation({ lists }: NavigationProps) {
  const { data } = useQuery(AUTHENTICATED_ITEM);
  const authItemLabel = data?.authenticatedItem?.label;

  return (
    <NavContainer>
      <NavList>
        <NavItem href="/">Dashboard</NavItem>
        <Divider />
        {lists.map((list) => (
          <NavItem key={list.key} href={getHrefFromList(list)}>
            {list.label}
          </NavItem>
        ))}
        <NavItem href="/sync-store">Sync Store</NavItem>
        <NavItem href="/decrypt-recipient">Decrypt recipient</NavItem>
      </NavList>
      <NavFooter>
        {authItemLabel && <SignoutButton authItemLabel={authItemLabel} />}
        <DeveloperResourcesMenu />
      </NavFooter>
    </NavContainer>
  );
}

const END_SESSION: TypedDocumentNode<{ endSession: boolean }> = gql`
  mutation KsAuthEndSession {
    endSession
  }
`;

function SignoutButton({ authItemLabel }: { authItemLabel: string }) {
  const navigate = useNavigate();
  const [endSession, { data }] = useMutation(END_SESSION);

  useEffect(() => {
    if (data?.endSession) navigate('/signin');
  }, [data, navigate]);

  return (
    <TooltipTrigger>
      <ActionButton onPress={() => endSession()}>Sign out</ActionButton>
      <Tooltip>
        <Text>
          Signed in as <strong>{authItemLabel}</strong>
        </Text>
      </Tooltip>
    </TooltipTrigger>
  );
}
