import styled from 'styled-components';

/**
 * A blank, background-coloured screen shown for the split second a feature's
 * code chunk loads on app start (from the service worker cache once installed).
 * Deliberately empty: a spinner would only flash.
 */
export function RouteLoading() {
  return <Blank aria-busy="true" aria-label="Loading" />;
}

const Blank = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.bg};
`;
