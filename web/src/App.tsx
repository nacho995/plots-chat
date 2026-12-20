import { useState } from 'react'
import { logCleared, sendMessage } from './chatSlice.ts'
import Composer from './Composer.tsx'
import MessageLog from './MessageLog.tsx'
import { useAppDispatch, useAppSelector } from './store.ts'

export default function App() {
  const dispatch = useAppDispatch()
  const { messages, status, error } = useAppSelector((state) => state.chat)
  const [draft, setDraft] = useState('')
  const busy = status === 'loading'

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || busy) return
    setDraft('')
    // If the request fails the slice removes the message from the log, so we
    // hand the text back to the input instead of making the user retype it.
    void dispatch(sendMessage(trimmed))
      .unwrap()
      .catch(() => setDraft(trimmed))
  }

  return (
    <div className="page">
      <header className="masthead">
        <p className="masthead-name">Mixing assistant</p>
        {messages.length > 0 && (
          <button
            type="button"
            className="quiet-button"
            disabled={busy}
            onClick={() => dispatch(logCleared())}
          >
            Start a new log
          </button>
        )}
      </header>

      <MessageLog messages={messages} busy={busy} onExample={send} />

      <Composer
        draft={draft}
        busy={busy}
        error={status === 'failed' ? error : null}
        onDraftChange={setDraft}
        onSend={() => send(draft)}
      />
    </div>
  )
}
