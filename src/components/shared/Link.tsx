import React from 'react';
import { Link as RouterLink, type LinkProps as RouterLinkProps } from 'react-router-dom';

export interface LinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  href: string;
  replace?: boolean;
  prefetch?: boolean;
  scroll?: boolean;
  state?: RouterLinkProps['state'];
}

const EXTERNAL_PROTOCOL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, replace, prefetch: _prefetch, scroll: _scroll, state, target, rel, ...rest }, ref) => {
    const isExternal = EXTERNAL_PROTOCOL_RE.test(href) || target === '_blank';

    if (isExternal || href.startsWith('#')) {
      const safeRel = target === '_blank' && !rel ? 'noopener noreferrer' : rel;
      return <a ref={ref} href={href} target={target} rel={safeRel} {...rest} />;
    }

    return (
      <RouterLink
        ref={ref}
        to={href}
        replace={replace}
        state={state}
        target={target}
        rel={rel}
        {...rest}
      />
    );
  }
);

Link.displayName = 'Link';

export default Link;
