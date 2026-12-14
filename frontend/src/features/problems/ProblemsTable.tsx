import { ArrowUpRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import type { ProblemListItem } from './api'
import { Difficulty } from './Difficulty'
import { ProblemTopics } from './ProblemTopics'

export function ProblemsTable({ problems, selectedTag }: { problems: ProblemListItem[]; selectedTag: string }) {
  return (
    <table className="problems-table">
      <thead>
        <tr><th scope="col" className="problem-status">Status</th><th scope="col">Problem</th><th scope="col">Difficulty</th></tr>
      </thead>
      <tbody>
        {problems.map(problem => (
          <tr key={problem.id}>
            <td className="problem-status">
              {problem.solved
                ? <span className="problem-solved" role="img" aria-label="Solved" title="Solved"><CircleCheck size={18} aria-hidden="true" /></span>
                : <span className="problem-unsolved" role="img" aria-label="Unsolved" title="Unsolved">—</span>}
            </td>
            <td>
              <Link to={'/problems/' + problem.id} className="problem-link">
                <span className="problem-number" aria-hidden="true">{problem.id}</span>
                <span>{problem.title}</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </Link>
              <ProblemTopics tags={problem.tags} selectedTag={selectedTag} />
            </td>
            <td><Difficulty value={problem.difficulty} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
