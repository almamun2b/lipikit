import {
  LipikitBubbleMenus,
  LipikitContent,
  LipikitDialogs,
  LipikitRoot,
  LipikitToolbar,
} from 'lipikit';
import { Maximize2, Minimize2, Minus, Pencil, X } from 'lucide-react';
import { useRef, useState } from 'react';

import './mail-compose.css';

/** Outside the component, so it runs when the field appears and never again. */
const focus = (field: HTMLInputElement | null) => field?.focus();

type Size = 'normal' | 'small' | 'large';

export function MailCompose() {
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<Size>('normal');
  const [message, setMessage] = useState('');
  const [sentTo, setSentTo] = useState('');
  const composeButton = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    setSize('normal');
    composeButton.current?.focus();
  };

  return (
    <>
      <button
        ref={composeButton}
        type="button"
        className="compose-button"
        onClick={() => {
          setSentTo('');
          setOpen(true);
        }}
      >
        <Pencil size={18} aria-hidden="true" /> Compose
      </button>
      <p role="status">{sentTo ? `Sent to ${sentTo}.` : ''}</p>

      {open ? (
        <form
          role="dialog"
          aria-label="New message"
          className="compose"
          data-size={size}
          onSubmit={(event) => {
            event.preventDefault();
            // `message` is the HTML. Send it, and clean it on your server.
            const to = new FormData(event.currentTarget).get('to');
            setSentTo(typeof to === 'string' ? to : '');
            setMessage('');
            close();
          }}
        >
          <header className="compose-head">
            <strong>New message</strong>
            <button
              type="button"
              aria-label={size === 'small' ? 'Show the message' : 'Minimise'}
              onClick={() => setSize(size === 'small' ? 'normal' : 'small')}
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={size === 'large' ? 'Make it smaller' : 'Make it larger'}
              onClick={() => setSize(size === 'large' ? 'normal' : 'large')}
            >
              {size === 'large' ? (
                <Minimize2 size={16} aria-hidden="true" />
              ) : (
                <Maximize2 size={16} aria-hidden="true" />
              )}
            </button>
            <button type="button" aria-label="Close, and keep the draft" onClick={close}>
              <X size={16} aria-hidden="true" />
            </button>
          </header>

          <div className="compose-body" hidden={size === 'small'}>
            <input name="to" type="email" aria-label="To" placeholder="To" required ref={focus} />
            <input name="subject" aria-label="Subject" placeholder="Subject" />
            <LipikitRoot
              label="Message"
              placeholder="Write your message…"
              toolbar="bold italic underline color | bulletList orderedList | link emoji"
              // A letter is short: no grip beside its lines.
              dragHandle={false}
              value={message}
              onChange={setMessage}
              style={{ border: 0 }}
            >
              <LipikitContent />
              <div className="compose-foot">
                <button type="submit" className="compose-send">
                  Send
                </button>
                <LipikitToolbar />
              </div>
              <LipikitBubbleMenus />
              <LipikitDialogs />
            </LipikitRoot>
          </div>
        </form>
      ) : null}
    </>
  );
}
