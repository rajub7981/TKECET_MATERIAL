export default function Card({ children, className = '', interactive = false, as: Tag = 'div', ...rest }) {
  return (
    <Tag
      className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md ${
        interactive ? 'hover:border-light-primary hover:bg-primary-tint/20 transition-colors duration-state-change' : ''
      } ${className}`}
      {...rest}
    >{children}</Tag>
  );
}
