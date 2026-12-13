import { ArrowRight, ChartNoAxesColumnIncreasing, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Page } from '../components/Page'
import './home.css'

// Shows LiteCode updates and a problem to try.
export function HomePage() {
  return (
    <Page title="News">
      <section className="news-feed" aria-label="LiteCode news">
        <article className="panel news-feature">
          <div className="news-feature-copy">
            <p className="news-kicker">Featured problem</p>
            <h2>Balanced Brackets</h2>
            <p className="news-description">
              Every opening bracket needs a match. Can you tell when they close in the wrong order?
            </p>
            <Link className="button primary news-action" to="/problems/2">
              Solve Balanced Brackets <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="news-examples">
            <div className="news-example">
              <code>{'{[()]}'}</code>
              <span className="news-example-valid">Valid</span>
            </div>
            <div className="news-example">
              <code>{'([)]'}</code>
              <span className="news-example-invalid">Invalid</span>
            </div>
          </div>
        </article>

        <article className="panel news-update">
          <CircleCheck className="news-update-icon" size={22} aria-hidden="true" />
          <h2>Track what you’ve solved</h2>
          <p className="news-description">
            Accepted submissions mark problems as solved. Use the Solved filter to find them again.
          </p>
          <Link className="news-link" to="/problems">
            Browse problems <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article className="panel news-update">
          <ChartNoAxesColumnIncreasing className="news-update-icon" size={22} aria-hidden="true" />
          <h2>See how your solution compares</h2>
          <p className="news-description">
            Open an accepted submission to see how its runtime and memory compare with other accepted
            solutions to the same problem in the same language.
          </p>
        </article>

        <article className="panel news-update" style={{ gridColumn: '1 / -1' }}>
          <h2>Start fresh in the editor</h2>
          <p className="news-description">
            Use <strong>Reset to starter code</strong> to restore the original Java template.
            Changed your mind? Press <kbd>Ctrl+Z</kbd> in the editor to get your draft back.
          </p>
        </article>

        <article className="panel news-update" style={{ gridColumn: '1 / -1' }}>
          <h2>Practice in random order</h2>
          <p className="news-description">
            Open any problem and click the shuffle button next to the navigation arrows.
            The arrows will take you through the catalog in a random order.
          </p>
        </article>
      </section>
    </Page>
  )
}
