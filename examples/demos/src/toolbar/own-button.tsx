import { DefaultButton, DefaultDialog, LipikitEditor, type Components } from 'lipikit';

/** Give your own button and window, or change a little about the ones there are. */
const components: Components = {
  Button: ({ children, ...props }) => (
    <DefaultButton {...props} style={{ borderRadius: 999, ...props.style }}>
      {children}
    </DefaultButton>
  ),
  Dialog: ({ children, ...props }) => (
    <DefaultDialog {...props} title={`My site: ${props.title}`}>
      {children}
    </DefaultDialog>
  ),
};

export function OwnButton() {
  return (
    <LipikitEditor
      label="Body"
      toolbar="bold italic | link"
      components={components}
      defaultValue="<p>Open the link window to see its title.</p>"
    />
  );
}
