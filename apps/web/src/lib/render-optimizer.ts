import { memo, useEffect, useRef, ComponentType } from 'react';

type PropsAreEqual<P> = (prevProps: P, nextProps: P) => boolean;

export function shouldMemoize<P extends Record<string, any>>(
  Component: ComponentType<P>,
  propsAreEqual?: PropsAreEqual<P>,
): ComponentType<P> {
  return memo(Component, propsAreEqual);
}

export function useRenderCount(componentName: string): number {
  const countRef = useRef(0);

  useEffect(() => {
    countRef.current += 1;
  });

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[RenderCount] ${componentName} rendered ${countRef.current} times`);
    }
  });

  return countRef.current;
}

type PlainObject = Record<string, any>;

export function useWhyDidYouUpdate(componentName: string, props: PlainObject): void {
  const prevProps = useRef<PlainObject>(props);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    if (!prevProps.current) {
      prevProps.current = props;
      return;
    }

    const allKeys = Object.keys({ ...prevProps.current, ...props });
    const changes: Record<string, { from: unknown; to: unknown }> = {};

    for (const key of allKeys) {
      if (prevProps.current[key] !== props[key]) {
        changes[key] = {
          from: prevProps.current[key],
          to: props[key],
        };
      }
    }

    if (Object.keys(changes).length > 0) {
      console.group(`[WhyDidYouUpdate] ${componentName}`);
      console.log('Changed props:', changes);
      console.groupEnd();
    }

    prevProps.current = props;
  });
}
