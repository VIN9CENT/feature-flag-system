declare module "react" {
  export function StrictMode(props: { children?: unknown }): unknown;

  export function useEffect(
    effect: () => void | (() => void) | Promise<void>,
    deps?: unknown[],
  ): void;

  export function useState<T>(
    initialValue: T,
  ): [T, (value: T | ((previous: T) => T)) => void];
}

declare module "react-dom/client" {
  export function createRoot(element: HTMLElement): {
    render(node: unknown): void;
  };
}

declare module "react/jsx-runtime" {
  export const Fragment: unknown;
  export function jsx(type: unknown, props: unknown, key?: unknown): unknown;
  export function jsxs(type: unknown, props: unknown, key?: unknown): unknown;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elementName: string]: any;
  }
}
