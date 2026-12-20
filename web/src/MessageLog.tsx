import { useEffect, useRef } from 'react'
import Markdown from 'react-markdown'
import type { ChatMessage } from './chatSlice.ts'

// Real requests the assistant can answer, shown while the log is empty.
const EXAMPLES = [
  'Readings from mixing run 7: 0.8, 1.2, 0.95, 1.1, 0.7. Give me the average and plot the run.',
  'Run 12 read 2.1, 2.4, 2.2, 3.0, 2.3. Is any reading far from the rest? Plot it.',
]

interface MessageLogProps {
  messages: ChatMessage[]
  busy: boolean
  /** Called with the full text of an example the user picked. */
  onExample: (text: string) => void
}

/** "/plots/run_7.png?t=123" -> "7". Null when the name has no run number. */
function runNumber(plotUrl: string): string | null {
  return /run_(\d+)/.exec(plotUrl)?.[1] ?? null
}

function PlotFigure({ url }: { url: string }) {
  const run = runNumber(url)
  return (
    <figure className="plot">
      <img
        src={url}
        alt={run ? `Line chart of the readings for run ${run}` : 'Line chart of the readings'}
      />
      {run && <figcaption>Run {run}</figcaption>}
    </figure>
  )
}

export default function MessageLog({ messages, busy, onExample }: MessageLogProps) {
  const endRef = useRef<HTMLDivElement>(null)

  // Keep the newest entry in view as the log grows.
  useEffect(() => {
    if (messages.length > 0) {
      endRef.current?.scrollIntoView({ block: 'end' })
    }
  }, [messages.length, busy])

  if (messages.length === 0) {
    return (
      <main className="log">
        <section className="entry">
          <div className="entry-body">
            <h1 className="headline">
              Paste a run&rsquo;s readings. Get the numbers and the chart.
            </h1>
            <p className="lede">
              Type the measurements from a mixing run and ask for what you need:
              the average, the range, a plot. Follow-up questions remember the
              run you were talking about.
            </p>
            <p className="examples-intro">Or send one of these:</p>
            <ul className="examples">
              {EXAMPLES.map((example) => (
                <li key={example}>
                  <button type="button" onClick={() => onExample(example)}>
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="log" aria-live="polite">
      {messages.map((message, index) => (
        // Entries are only ever appended or cleared, so the index is a stable key.
        <section className="entry" key={index}>
          <p className="entry-speaker">
            {message.role === 'user' ? 'You' : 'Assistant'}
          </p>
          <div className="entry-body">
            {message.role === 'user' ? (
              <p className="entry-question">{message.content}</p>
            ) : (
              // react-markdown never renders raw HTML, so model output is safe here.
              <Markdown>{message.content}</Markdown>
            )}
            {message.plots.map((url) => (
              <PlotFigure key={url} url={url} />
            ))}
          </div>
        </section>
      ))}

      {busy && (
        <section className="entry">
          <p className="entry-speaker">Assistant</p>
          <div className="entry-body">
            <p className="working">
              Working on the readings
              <span className="working-dots" aria-hidden="true">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </p>
          </div>
        </section>
      )}
      <div ref={endRef} className="log-end" />
    </main>
  )
}
