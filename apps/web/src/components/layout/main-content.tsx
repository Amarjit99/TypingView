interface MainContentProps {
  children: React.ReactNode;
  className?: string;
}

export function MainContent({ children, className }: MainContentProps) {
  return (
    <div id="main-content" role="main" tabIndex={-1} className={className}>
      {children}
    </div>
  );
}
