import type { FormEvent, KeyboardEvent } from 'react'

interface ComposerProps {
  draft: string
  busy: boolean
  /** Short cause of the last failed send, or null when there is none. */
  error: string | null
  onDraftChange: (text: string) => void
  onSend: () => void
}

export default function Composer({
  draft,
  busy,
  error,
  onDraftChange,
  onSend,
}: ComposerProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSend()
  }

  // Enter sends; Shift+Enter keeps its normal meaning of a new line.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      onSend()
    }
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      {error && (
        <p className="composer-error" role="alert">
          Message not sent: {error}. Check that the gateway (port 3000) and the
          Python service (port 8000) are running, then send it again. Your text
          is back in the box.
        </p>
      )}
      <div className="composer-row">
        <label className="visually-hidden" htmlFor="draft">
          Readings or a question
        </label>
        <textarea
          id="draft"
          rows={2}
          value={draft}
          placeholder="Readings from mixing run 7: 0.8, 1.2, 0.95…"
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button type="submit" className="send-button" disabled={busy || !draft.trim()}>
          {busy ? 'Sending…' : 'Send'}
        </button>
      </div>
    </form>
  )
}
