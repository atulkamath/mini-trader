# How I built Mini Trader with AI

This is how I build production apps at work too: spec first, then agents build in small, checked steps. I use these skills and agents regularly on production code, and I've tweaked them to fit how I work:

```
Skills:  github.com/ulpi-io/skills
Agents:  github.com/ulpi-io/agents
```

I use them because each one brings a checklist I'd otherwise have to remember every time:

- **Planning skills** split the work into small tasks with clear checks, and review the plan for scope and missing tests before any code is written.
- **The React agent and its reviewer** cover component state, accessibility, performance and browser behaviour.
- **The Express agent and its reviewer** cover validation, error handling, security and logging.

I didn't need my full set of agents here, because this is a small take-home app with a single user. I kept the stack simple for the same reason.

## The process

1. **Spec.** A planning skill (`.claude/skills/plan-to-task-list-with-dag`) turned the brief into a plan before any code: the API and data contracts, ten tasks ordered by what depends on what, a check for each task, and what not to build. The plan is in `.ulpi/plans/mini-trader.md`.
2. **Challenge.** A plan-review skill and I cut the scope before any code was written.
3. **Build.** A specialist agent built one task at a time: the Express agent for the backend, and the React agent for the frontend. Both follow the rules in `AGENTS.md`, which also lists what not to add.
4. **Check.** Type checks and tests run for each task.
5. **Review and commit.** I run the app, review the important files and ask for changes. Each task is one commit, followed by separate commits for my review fixes, so the git history follows the plan.

## The plan

```
1. Project rules and plan
2. Shared data types
   ├── 3. Mock market → 4. REST API → 5. Live prices by socket   (Express agent)
   └── 6. Web setup and theme                                     (React agent)
7. Live stock list           (needs 5 and 6)
8. Watchlist stars
9. Stock detail and chart
10. Final review and README
```

## What I changed along the way

- Cut the first plan from 24 tasks to 10. The planning skill keeps each task to three files or fewer, which suits a large codebase but split this small app into too many handoffs and commits. I merged them into one task per feature, each still checked on its own.
- Slowed prices from every second to every two, after trying a prototype.
- I review each task before it's committed. This is a rule in `AGENTS.md`, added after the backend was built.

Commits made with AI are marked `Co-Authored-By: Claude`.
